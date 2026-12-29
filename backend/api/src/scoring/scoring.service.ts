import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InningsStatus, MatchResultType, MatchStatus, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import type {
  CorrectDeliveryDto,
  CreateCommentaryDto,
  FinalizeMatchDto,
  ManualScoreAdjustmentDto,
  RecordDeliveryDto,
  StartNextInningsDto,
} from './dto/scoring.dto';
import {
  computeInningsState,
  type ComputedInningsState,
  isLegalDelivery,
  validateDeliveryLegality,
} from './scoring-engine';
import {
  computeBattingAverage,
  computeBowlingEconomy,
  computeNetRunRate,
  computeStrikeRate,
  type TeamMatchNrrInput,
} from './stats-calculator';

@Injectable()
export class ScoringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    @Optional() private readonly realtime?: RealtimeService,
  ) {}

  async recordDelivery(
    tournamentId: string,
    matchId: string,
    inningsId: string,
    dto: RecordDeliveryDto,
    actor: AuthenticatedUser,
  ) {
    if (dto.strikerId === dto.nonStrikerId) {
      throw new BadRequestException('Striker and non-striker must be different players');
    }

    const outcome = await this.prisma.$transaction(async (tx) => {
      const innings = await tx.innings.findFirst({
        where: { id: inningsId, matchId, tournamentId },
        include: {
          match: true,
          deliveries: {
            include: { wicket: true },
            orderBy: { sequenceNo: 'asc' },
          },
          manualAdjustments: { orderBy: { createdAt: 'asc' } },
        },
      });
      if (!innings) {
        throw new NotFoundException('Innings not found in this match/tournament');
      }
      if (innings.match.status !== MatchStatus.LIVE) {
        throw new ConflictException(`Cannot record delivery when match status is ${innings.match.status}`);
      }

      // Idempotency guard: duplicate key returns existing confirmed state
      const existingByKey = await tx.delivery.findUnique({
        where: {
          inningsId_idempotencyKey: {
            inningsId,
            idempotencyKey: dto.idempotencyKey,
          },
        },
      });
      if (existingByKey) {
        const snapshot = this.computeFromInningsRow(innings);
        return {
          duplicate: true,
          deliveryId: existingByKey.id,
          inningsId,
          state: this.serializeState(snapshot),
        };
      }

      if (innings.status !== InningsStatus.IN_PROGRESS) {
        throw new ConflictException(`Cannot record delivery when innings status is ${innings.status}`);
      }

      const preState = this.computeFromInningsRow(innings);
      if (preState.isCompleted) {
        throw new ConflictException(`Innings already completed (${preState.completionReason})`);
      }

      // Bowler eligibility guards
      if (preState.lastCompletedOverBowlerId === dto.bowlerId && preState.legalBalls % 6 === 0 && preState.legalBalls > 0) {
        throw new BadRequestException('Same bowler cannot bowl consecutive overs');
      }
      const maxOversPerBowler = innings.match.maxOversPerBowler;
      if (maxOversPerBowler && isLegalDelivery(dto.extraType ?? null)) {
        const bowlerBalls = preState.bowlers.get(dto.bowlerId)?.ballsBowled ?? 0;
        if (bowlerBalls >= maxOversPerBowler * 6) {
          throw new BadRequestException(`Bowler has already reached max quota of ${maxOversPerBowler} overs`);
        }
      }

      const validationError = validateDeliveryLegality({
        runsOffBat: dto.runsOffBat,
        extraType: dto.extraType ?? null,
        extraRuns: dto.extraRuns,
        isFreeHit: preState.nextBallIsFreeHit,
        wicket: dto.wicket ?? null,
      });
      if (validationError) {
        throw new BadRequestException(validationError);
      }

      const maxSeq = innings.deliveries.reduce((m, d) => Math.max(m, d.sequenceNo), 0);
      const nextSeq = maxSeq + 1;

      const created = await tx.delivery.create({
        data: {
          inningsId,
          matchId,
          sequenceNo: nextSeq,
          idempotencyKey: dto.idempotencyKey,
          overNumber: Math.floor(preState.legalBalls / 6),
          ballInOver: isLegalDelivery(dto.extraType ?? null)
            ? (preState.legalBalls % 6) + 1
            : preState.legalBalls % 6,
          strikerId: dto.strikerId,
          nonStrikerId: dto.nonStrikerId,
          bowlerId: dto.bowlerId,
          runsOffBat: dto.runsOffBat,
          extraType: dto.extraType ?? null,
          extraRuns: dto.extraRuns,
          isLegalBall: isLegalDelivery(dto.extraType ?? null),
          isFreeHit: preState.nextBallIsFreeHit,
          recordedByUserId: actor.id,
        },
      });

      if (dto.wicket) {
        const nextFall = preState.fallOfWickets.length + 1;
        await tx.wicket.create({
          data: {
            deliveryId: created.id,
            dismissalType: dto.wicket.dismissalType,
            dismissedBatterId: dto.wicket.dismissedBatterId,
            fielderId: dto.wicket.fielderId,
            incomingBatterId: dto.wicket.incomingBatterId,
            fallOrder: Math.min(10, nextFall),
            teamScoreAtFall: preState.totalRuns + dto.runsOffBat + dto.extraRuns,
            oversTextAtFall: preState.oversText,
          },
        });
      }

      const updatedState = await this.recomputeAndPersistInnings(tx, matchId, inningsId);

      return {
        duplicate: false,
        deliveryId: created.id,
        inningsId,
        sequenceNo: nextSeq,
        state: this.serializeState(updatedState),
      };
    });

    // Post-commit WebSocket broadcast — skipped for duplicate idempotent retries!
    if (!outcome.duplicate) {
      this.realtime?.publish({
        eventType: 'delivery.recorded',
        matchId,
        tournamentId,
        payload: {
          deliveryId: outcome.deliveryId,
          inningsId,
          sequenceNo: outcome.sequenceNo,
          state: outcome.state,
        },
      });
      if (dto.wicket) {
        this.realtime?.publish({
          eventType: 'wicket.recorded',
          matchId,
          tournamentId,
          payload: {
            deliveryId: outcome.deliveryId,
            inningsId,
            dismissalType: dto.wicket.dismissalType,
            dismissedBatterId: dto.wicket.dismissedBatterId,
            state: outcome.state,
          },
        });
      }
      if (outcome.state.isCompleted) {
        this.realtime?.publish({
          eventType: 'innings.changed',
          matchId,
          tournamentId,
          payload: {
            inningsId,
            status: InningsStatus.COMPLETED,
            completionReason: outcome.state.completionReason,
            state: outcome.state,
          },
        });
      }
    }

    return outcome;
  }

  async correctDelivery(
    tournamentId: string,
    matchId: string,
    inningsId: string,
    deliveryId: string,
    dto: CorrectDeliveryDto,
    actor: AuthenticatedUser,
  ) {
    const outcome = await this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findFirst({
        where: { id: deliveryId, inningsId, matchId, innings: { tournamentId } },
        include: { wicket: true },
      });
      if (!delivery) {
        throw new NotFoundException('Delivery not found in this innings');
      }

      const nextExtraType =
        dto.extraType !== undefined ? dto.extraType : delivery.extraType;
      const nextRunsOffBat =
        dto.runsOffBat !== undefined ? dto.runsOffBat : delivery.runsOffBat;
      const nextExtraRuns =
        dto.extraRuns !== undefined ? dto.extraRuns : delivery.extraRuns;
      const nextIsVoided = dto.isVoided ?? delivery.isVoided;

      if (!nextIsVoided) {
        const err = validateDeliveryLegality({
          runsOffBat: nextRunsOffBat,
          extraType: nextExtraType,
          extraRuns: nextExtraRuns,
          isFreeHit: delivery.isFreeHit,
          wicket: delivery.wicket,
        });
        if (err) {
          throw new BadRequestException(err);
        }
      }

      await tx.delivery.update({
        where: { id: deliveryId },
        data: {
          runsOffBat: nextRunsOffBat,
          extraType: nextExtraType,
          extraRuns: nextExtraRuns,
          isLegalBall: isLegalDelivery(nextExtraType),
          isVoided: nextIsVoided,
          correctionNote: dto.reason.trim(),
          correctedByUserId: actor.id,
          correctedAt: new Date(),
        },
      });

      const updatedState = await this.recomputeAndPersistInnings(tx, matchId, inningsId);

      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: 'DELIVERY_CORRECTED',
          entityType: 'Delivery',
          entityId: deliveryId,
          reason: dto.reason.trim(),
          beforeJson: {
            runsOffBat: delivery.runsOffBat,
            extraType: delivery.extraType,
            extraRuns: delivery.extraRuns,
            isVoided: delivery.isVoided,
          },
          afterJson: {
            runsOffBat: nextRunsOffBat,
            extraType: nextExtraType,
            extraRuns: nextExtraRuns,
            isVoided: nextIsVoided,
          },
        },
        tx,
      );

      return {
        deliveryId,
        inningsId,
        state: this.serializeState(updatedState),
      };
    });
    this.realtime?.publish({
      eventType: 'delivery.corrected',
      matchId,
      tournamentId,
      payload: outcome,
    });
    return outcome;
  }

  async addManualAdjustment(
    tournamentId: string,
    matchId: string,
    inningsId: string,
    dto: ManualScoreAdjustmentDto,
    actor: AuthenticatedUser,
  ) {
    const outcome = await this.prisma.$transaction(async (tx) => {
      const innings = await tx.innings.findFirst({
        where: { id: inningsId, matchId, tournamentId },
        select: { id: true },
      });
      if (!innings) {
        throw new NotFoundException('Innings not found');
      }

      const adj = await tx.manualScoreAdjustment.create({
        data: {
          inningsId,
          matchId,
          runsDelta: dto.runsDelta,
          wicketsDelta: dto.wicketsDelta,
          legalBallsDelta: dto.legalBallsDelta,
          reason: dto.reason.trim(),
          createdByUserId: actor.id,
        },
      });

      const updatedState = await this.recomputeAndPersistInnings(tx, matchId, inningsId);

      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: 'MANUAL_SCORE_ADJUSTED',
          entityType: 'ManualScoreAdjustment',
          entityId: adj.id,
          reason: dto.reason.trim(),
          afterJson: {
            runsDelta: dto.runsDelta,
            wicketsDelta: dto.wicketsDelta,
            legalBallsDelta: dto.legalBallsDelta,
          },
        },
        tx,
      );

      return { adjustment: adj, state: this.serializeState(updatedState) };
    });

    this.realtime?.publish({
      eventType: 'innings.changed',
      matchId,
      tournamentId,
      payload: { inningsId, reason: 'MANUAL_SCORE_ADJUSTED', state: outcome.state },
    });
    return outcome;
  }

  async startNextInnings(
    tournamentId: string,
    matchId: string,
    dto: StartNextInningsDto,
    actor: AuthenticatedUser,
  ) {
    if (dto.openingBatter1Id === dto.openingBatter2Id) {
      throw new BadRequestException('Opening batters must be different players');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const match = await tx.match.findFirst({
        where: { id: matchId, tournamentId },
        include: { innings: { orderBy: { inningsNumber: 'asc' } } },
      });
      if (!match) {
        throw new NotFoundException('Match not found');
      }
      if (match.status !== MatchStatus.LIVE) {
        throw new ConflictException(`Match is not LIVE (status=${match.status})`);
      }

      const last = match.innings[match.innings.length - 1];
      if (!last) {
        throw new BadRequestException('First innings has not been started');
      }
      if (last.status === InningsStatus.IN_PROGRESS) {
        throw new ConflictException('Previous innings is still in progress');
      }

      const isSuperOver = Boolean(dto.isSuperOver);
      const nextBattingTeamId = last.bowlingTeamId;
      const nextBowlingTeamId = last.battingTeamId;
      const nextNumber = last.inningsNumber + 1;
      const targetRuns = !isSuperOver && nextNumber === 2 ? last.totalRuns + 1 : isSuperOver && nextNumber % 2 === 0 ? last.totalRuns + 1 : null;

      const createdInnings = await tx.innings.create({
        data: {
          tournamentId,
          matchId,
          inningsNumber: nextNumber,
          isSuperOver,
          battingTeamId: nextBattingTeamId,
          bowlingTeamId: nextBowlingTeamId,
          openingBatter1Id: dto.openingBatter1Id,
          openingBatter2Id: dto.openingBatter2Id,
          openingBowlerId: dto.openingBowlerId,
          maxOvers: isSuperOver ? 1 : match.oversPerInnings,
          targetRuns,
          status: InningsStatus.IN_PROGRESS,
          startedAt: new Date(),
        },
      });

      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: isSuperOver ? 'SUPER_OVER_STARTED' : 'INNINGS_STARTED',
          entityType: 'Innings',
          entityId: createdInnings.id,
          afterJson: { inningsNumber: nextNumber, targetRuns, isSuperOver },
        },
        tx,
      );

      return createdInnings;
    });

    this.realtime?.publish({
      eventType: 'innings.changed',
      matchId,
      tournamentId,
      payload: {
        inningsId: created.id,
        inningsNumber: created.inningsNumber,
        isSuperOver: created.isSuperOver,
        targetRuns: created.targetRuns,
        status: InningsStatus.IN_PROGRESS,
      },
    });
    return created;
  }

  async finalizeMatch(
    tournamentId: string,
    matchId: string,
    dto: FinalizeMatchDto,
    actor: AuthenticatedUser,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const match = await tx.match.findFirst({
        where: { id: matchId, tournamentId },
        include: { result: true },
      });
      if (!match) {
        throw new NotFoundException('Match not found');
      }
      if (match.status === MatchStatus.COMPLETED) {
        throw new ConflictException('Match is already finalized');
      }

      if (
        (dto.resultType === MatchResultType.WIN_BY_RUNS ||
          dto.resultType === MatchResultType.WIN_BY_WICKETS ||
          dto.resultType === MatchResultType.TIE_SUPER_OVER ||
          dto.resultType === MatchResultType.WALKOVER) &&
        !dto.winnerTeamId
      ) {
        throw new BadRequestException(`winnerTeamId is required for ${dto.resultType}`);
      }
      if (dto.winnerTeamId && dto.winnerTeamId !== match.teamAId && dto.winnerTeamId !== match.teamBId) {
        throw new BadRequestException('Winner team must be one of the participating teams');
      }

      const now = new Date();
      const savedResult = await tx.matchResult.upsert({
        where: { matchId },
        update: {
          winnerTeamId: dto.winnerTeamId ?? null,
          resultType: dto.resultType,
          marginText: dto.marginText,
          playerOfTheMatchId: dto.playerOfTheMatchId ?? null,
          resolutionNote: dto.resolutionNote,
          finalizedByUserId: actor.id,
          finalizedAt: now,
        },
        create: {
          tournamentId,
          matchId,
          winnerTeamId: dto.winnerTeamId ?? null,
          resultType: dto.resultType,
          marginText: dto.marginText,
          playerOfTheMatchId: dto.playerOfTheMatchId ?? null,
          resolutionNote: dto.resolutionNote,
          finalizedByUserId: actor.id,
          finalizedAt: now,
        },
      });

      await tx.innings.updateMany({
        where: { matchId, status: InningsStatus.IN_PROGRESS },
        data: { status: InningsStatus.COMPLETED, completedAt: now },
      });

      await tx.match.update({
        where: { id: matchId },
        data: { status: MatchStatus.COMPLETED, completedAt: now },
      });

      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: 'MATCH_FINALIZED',
          entityType: 'MatchResult',
          entityId: savedResult.id,
          reason: dto.resolutionNote,
          afterJson: {
            resultType: dto.resultType,
            winnerTeamId: dto.winnerTeamId ?? null,
            marginText: dto.marginText ?? null,
          },
        },
        tx,
      );

      return savedResult;
    });

    this.realtime?.publish({
      eventType: 'match.finalized',
      matchId,
      tournamentId,
      payload: {
        resultType: result.resultType,
        winnerTeamId: result.winnerTeamId,
        marginText: result.marginText,
        playerOfTheMatchId: result.playerOfTheMatchId,
      },
    });
    this.realtime?.publish({
      eventType: 'match.status_changed',
      matchId,
      tournamentId,
      payload: { status: MatchStatus.COMPLETED },
    });
    return result;
  }

  async createCommentary(
    tournamentId: string,
    matchId: string,
    dto: CreateCommentaryDto,
    actor: AuthenticatedUser,
  ) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournamentId },
      select: { id: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found in this tournament');
    }

    const isPublished = dto.isPublished ?? true;
    const saved = await this.prisma.commentary.create({
      data: {
        matchId,
        inningsId: dto.inningsId ?? null,
        deliveryId: dto.deliveryId ?? null,
        authorUserId: actor.id,
        language: dto.language,
        source: dto.source,
        body: dto.body.trim(),
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
    });
    if (isPublished) {
      this.realtime?.publish({
        eventType: 'commentary.published',
        matchId,
        tournamentId,
        payload: {
          id: saved.id,
          inningsId: saved.inningsId,
          deliveryId: saved.deliveryId,
          language: saved.language,
          source: saved.source,
          body: saved.body,
          publishedAt: saved.publishedAt,
        },
      });
    }
    return saved;
  }

  async getPublicScorecard(matchId: string) {
    return this.buildScorecard({ id: matchId, tournament: { isPublic: true } });
  }

  async getAdminScorecard(tournamentId: string, matchId: string) {
    return this.buildScorecard({ id: matchId, tournamentId });
  }

  async getInningsDeliveries(tournamentId: string, matchId: string, inningsId: string) {
    const innings = await this.prisma.innings.findFirst({
      where: { id: inningsId, matchId, tournamentId },
      select: { id: true, inningsNumber: true, battingTeamId: true, bowlingTeamId: true },
    });
    if (!innings) {
      throw new NotFoundException('Innings not found in this match/tournament');
    }

    const deliveries = await this.prisma.delivery.findMany({
      where: { inningsId, matchId },
      orderBy: { sequenceNo: 'desc' },
      include: {
        wicket: true,
        striker: { select: { id: true, fullName: true, fullNameBn: true } },
        nonStriker: { select: { id: true, fullName: true, fullNameBn: true } },
        bowler: { select: { id: true, fullName: true, fullNameBn: true } },
      },
    });

    return { innings, deliveries };
  }

  private async buildScorecard(where: Prisma.MatchWhereInput) {
    const match = await this.prisma.match.findFirst({
      where,
      include: {
        teamA: { select: { id: true, name: true, shortName: true, logoUrl: true } },
        teamB: { select: { id: true, name: true, shortName: true, logoUrl: true } },
        toss: true,
        result: {
          include: {
            playerOfTheMatch: { select: { id: true, fullName: true, fullNameBn: true } },
          },
        },
        innings: {
          orderBy: { inningsNumber: 'asc' },
          include: {
            deliveries: {
              include: { wicket: true },
              orderBy: { sequenceNo: 'asc' },
            },
            manualAdjustments: {
              orderBy: { createdAt: 'asc' },
              select: { id: true, runsDelta: true, wicketsDelta: true, legalBallsDelta: true, reason: true, createdAt: true },
            },
            performances: {
              include: {
                player: { select: { id: true, fullName: true, fullNameBn: true, photoUrl: true } },
              },
            },
          },
        },
      },
    });
    if (!match) {
      throw new NotFoundException('Match not found');
    }

    return {
      matchId: match.id,
      tournamentId: match.tournamentId,
      status: match.status,
      venue: match.venue,
      oversPerInnings: match.oversPerInnings,
      teamA: match.teamA,
      teamB: match.teamB,
      toss: match.toss,
      result: match.result,
      innings: match.innings.map((inn) => {
        const state = this.computeFromInningsRow({ ...inn, match });
        const playerNames = new Map(inn.performances.map((p) => [p.playerId, p.player]));
        return {
          inningsId: inn.id,
          inningsNumber: inn.inningsNumber,
          isSuperOver: inn.isSuperOver,
          battingTeamId: inn.battingTeamId,
          bowlingTeamId: inn.bowlingTeamId,
          openingBatter1Id: inn.openingBatter1Id,
          openingBatter2Id: inn.openingBatter2Id,
          openingBowlerId: inn.openingBowlerId,
          maxOvers: inn.maxOvers,
          targetRuns: inn.targetRuns,
          status: inn.status,
          version: inn.version,
          summary: this.serializeState(state),
          manualAdjustments: inn.manualAdjustments,
          batting: Array.from(state.batters.values()).map((b) => ({
            ...b,
            strikeRate: computeStrikeRate(b.runs, b.ballsFaced),
            player: playerNames.get(b.playerId) ?? null,
          })),
          bowling: Array.from(state.bowlers.values())
            .filter((b) => b.ballsBowled > 0 || b.widesConceded > 0 || b.noBallsConceded > 0)
            .map((b) => ({
              ...b,
              economy: computeBowlingEconomy(b.runsConceded, b.ballsBowled),
              player: playerNames.get(b.playerId) ?? null,
            })),
          fallOfWickets: state.fallOfWickets,
          lastDeliveryId: inn.deliveries.filter((d) => !d.isVoided).at(-1)?.id ?? null,
          deliveriesCount: inn.deliveries.length,
        };
      }),
    };
  }

  async getPublicCommentary(matchId: string) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournament: { isPublic: true } },
      select: { id: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found');
    }
    return this.prisma.commentary.findMany({
      where: { matchId, isPublished: true },
      orderBy: { publishedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        inningsId: true,
        deliveryId: true,
        language: true,
        source: true,
        body: true,
        publishedAt: true,
      },
    });
  }

  async getPublicStandings(tournamentId: string) {
    const t = await this.prisma.tournament.findFirst({
      where: { id: tournamentId, isPublic: true },
      select: { id: true, defaultOvers: true },
    });
    if (!t) {
      throw new NotFoundException('Tournament not found');
    }

    const [teams, matches, performances] = await Promise.all([
      this.prisma.team.findMany({
        where: { tournamentId },
        select: { id: true, name: true, shortName: true, logoUrl: true },
      }),
      this.prisma.match.findMany({
        where: { tournamentId, status: MatchStatus.COMPLETED },
        include: {
          result: true,
          innings: { where: { isSuperOver: false }, orderBy: { inningsNumber: 'asc' } },
        },
      }),
      this.prisma.playerMatchPerformance.findMany({
        where: { match: { tournamentId, status: MatchStatus.COMPLETED } },
        include: {
          player: { select: { id: true, fullName: true, fullNameBn: true, photoUrl: true } },
        },
      }),
    ]);

    const tableMap = new Map<
      string,
      {
        team: { id: string; name: string; shortName: string; logoUrl: string | null };
        played: number;
        won: number;
        lost: number;
        tied: number;
        noResult: number;
        points: number;
        nrrInputs: TeamMatchNrrInput[];
      }
    >();

    for (const team of teams) {
      tableMap.set(team.id, {
        team,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        noResult: 0,
        points: 0,
        nrrInputs: [],
      });
    }

    for (const m of matches) {
      const a = tableMap.get(m.teamAId);
      const b = tableMap.get(m.teamBId);
      if (!a || !b || !m.result) continue;

      a.played += 1;
      b.played += 1;

      if (m.result.resultType === MatchResultType.NO_RESULT || m.result.resultType === MatchResultType.ABANDONED) {
        a.noResult += 1;
        b.noResult += 1;
        a.points += 1;
        b.points += 1;
      } else if (m.result.winnerTeamId === m.teamAId) {
        a.won += 1;
        b.lost += 1;
        a.points += 2;
      } else if (m.result.winnerTeamId === m.teamBId) {
        b.won += 1;
        a.lost += 1;
        b.points += 2;
      } else {
        a.tied += 1;
        b.tied += 1;
        a.points += 1;
        b.points += 1;
      }

      if (m.innings.length >= 2) {
        const inn1 = m.innings[0];
        const inn2 = m.innings[1];
        const row1 = tableMap.get(inn1.battingTeamId);
        const row2 = tableMap.get(inn2.battingTeamId);
        if (row1 && row2) {
          row1.nrrInputs.push({
            runsScored: inn1.totalRuns,
            legalBallsFaced: inn1.legalBalls,
            allOutBatting: inn1.totalWickets >= 10,
            runsConceded: inn2.totalRuns,
            legalBallsBowled: inn2.legalBalls,
            allOutBowling: inn2.totalWickets >= 10,
            maxOversPerInnings: m.oversPerInnings,
          });
          row2.nrrInputs.push({
            runsScored: inn2.totalRuns,
            legalBallsFaced: inn2.legalBalls,
            allOutBatting: inn2.totalWickets >= 10,
            runsConceded: inn1.totalRuns,
            legalBallsBowled: inn1.legalBalls,
            allOutBowling: inn1.totalWickets >= 10,
            maxOversPerInnings: m.oversPerInnings,
          });
        }
      }
    }

    const standings = Array.from(tableMap.values())
      .map((r) => ({
        team: r.team,
        played: r.played,
        won: r.won,
        lost: r.lost,
        tied: r.tied,
        noResult: r.noResult,
        points: r.points,
        nrr: computeNetRunRate(r.nrrInputs),
      }))
      .sort((x, y) => y.points - x.points || y.nrr - x.nrr);

    const playerAgg = new Map<
      string,
      {
        player: { id: string; fullName: string; fullNameBn: string | null; photoUrl: string | null };
        runs: number;
        ballsFaced: number;
        dismissals: number;
        wickets: number;
        runsConceded: number;
        ballsBowled: number;
      }
    >();
    for (const p of performances) {
      let entry = playerAgg.get(p.playerId);
      if (!entry) {
        entry = {
          player: p.player,
          runs: 0,
          ballsFaced: 0,
          dismissals: 0,
          wickets: 0,
          runsConceded: 0,
          ballsBowled: 0,
        };
        playerAgg.set(p.playerId, entry);
      }
      entry.runs += p.battingRuns;
      entry.ballsFaced += p.ballsFaced;
      if (p.isOut) entry.dismissals += 1;
      entry.wickets += p.wicketsTaken;
      entry.runsConceded += p.runsConceded;
      entry.ballsBowled += p.ballsBowled;
    }

    const topRunScorers = Array.from(playerAgg.values())
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 10)
      .map((p) => ({
        player: p.player,
        runs: p.runs,
        battingAverage: computeBattingAverage(p.runs, p.dismissals),
        strikeRate: computeStrikeRate(p.runs, p.ballsFaced),
      }));

    const topWicketTakers = Array.from(playerAgg.values())
      .filter((p) => p.wickets > 0)
      .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)
      .slice(0, 10)
      .map((p) => ({
        player: p.player,
        wickets: p.wickets,
        economy: computeBowlingEconomy(p.runsConceded, p.ballsBowled),
      }));

    return { tournamentId, standings, topRunScorers, topWicketTakers };
  }

  private async recomputeAndPersistInnings(
    tx: Prisma.TransactionClient,
    matchId: string,
    inningsId: string,
  ): Promise<ComputedInningsState> {
    const innings = await tx.innings.findUniqueOrThrow({
      where: { id: inningsId },
      include: {
        match: true,
        deliveries: { include: { wicket: true }, orderBy: { sequenceNo: 'asc' } },
        manualAdjustments: { orderBy: { createdAt: 'asc' } },
      },
    });

    const state = this.computeFromInningsRow(innings);

    // Sync derived over/ball/free-hit fields on deliveries
    for (const d of innings.deliveries) {
      const meta = state.deliveriesMeta.get(d.id);
      if (meta && (d.overNumber !== meta.overNumber || d.ballInOver !== meta.ballInOver || d.isFreeHit !== meta.isFreeHit)) {
        await tx.delivery.update({
          where: { id: d.id },
          data: {
            overNumber: meta.overNumber,
            ballInOver: meta.ballInOver,
            isFreeHit: meta.isFreeHit,
          },
        });
      }
    }

    // Upsert authoritative projection on Innings + bump optimistic version
    await tx.innings.update({
      where: { id: inningsId },
      data: {
        totalRuns: state.totalRuns,
        totalWickets: state.totalWickets,
        legalBalls: state.legalBalls,
        extrasTotal: state.extrasTotal,
        extrasWides: state.extrasWides,
        extrasNoBalls: state.extrasNoBalls,
        extrasByes: state.extrasByes,
        extrasLegByes: state.extrasLegByes,
        extrasPenalty: state.extrasPenalty,
        status: state.isCompleted ? InningsStatus.COMPLETED : InningsStatus.IN_PROGRESS,
        completedAt: state.isCompleted ? new Date() : null,
        version: { increment: 1 },
      },
    });

    // Rebuild player_match_performances deterministically for this innings
    await tx.playerMatchPerformance.deleteMany({ where: { inningsId } });
    const allPlayerIds = new Set([...state.batters.keys(), ...state.bowlers.keys()]);
    if (allPlayerIds.size > 0) {
      await tx.playerMatchPerformance.createMany({
        data: Array.from(allPlayerIds).map((playerId) => {
          const bat = state.batters.get(playerId);
          const bowl = state.bowlers.get(playerId);
          return {
            matchId,
            inningsId,
            playerId,
            battingRuns: bat?.runs ?? 0,
            ballsFaced: bat?.ballsFaced ?? 0,
            fours: bat?.fours ?? 0,
            sixes: bat?.sixes ?? 0,
            isOut: bat?.isOut ?? false,
            dismissalText: bat?.dismissalText ?? null,
            ballsBowled: bowl?.ballsBowled ?? 0,
            maidens: bowl?.maidens ?? 0,
            runsConceded: bowl?.runsConceded ?? 0,
            wicketsTaken: bowl?.wicketsTaken ?? 0,
            widesConceded: bowl?.widesConceded ?? 0,
            noBallsConceded: bowl?.noBallsConceded ?? 0,
          };
        }),
      });
    }

    return state;
  }

  private computeFromInningsRow(innings: {
    maxOvers: number;
    targetRuns: number | null;
    openingBatter1Id: string | null;
    openingBatter2Id: string | null;
    openingBowlerId: string | null;
    match: { maxOversPerBowler: number | null; rulesJson: Prisma.JsonValue | null };
    deliveries: Array<{
      id: string;
      sequenceNo: number;
      strikerId: string;
      nonStrikerId: string;
      bowlerId: string;
      runsOffBat: number;
      extraType: Prisma.DeliveryGetPayload<{}>['extraType'];
      extraRuns: number;
      isVoided: boolean;
      wicket: {
        dismissalType: Prisma.WicketGetPayload<{}>['dismissalType'];
        dismissedBatterId: string;
        fielderId: string | null;
        incomingBatterId: string | null;
      } | null;
    }>;
    manualAdjustments: Array<{ runsDelta: number; wicketsDelta: number; legalBallsDelta: number }>;
  }): ComputedInningsState {
    const rules = (innings.match.rulesJson ?? {}) as { freeHitOnNoBall?: boolean };
    return computeInningsState(
      {
        maxOvers: innings.maxOvers,
        targetRuns: innings.targetRuns,
        openingBatter1Id: innings.openingBatter1Id,
        openingBatter2Id: innings.openingBatter2Id,
        openingBowlerId: innings.openingBowlerId,
        maxOversPerBowler: innings.match.maxOversPerBowler,
        freeHitOnNoBall: rules.freeHitOnNoBall ?? true,
      },
      innings.deliveries,
      innings.manualAdjustments,
    );
  }

  private serializeState(state: ComputedInningsState) {
    return {
      totalRuns: state.totalRuns,
      totalWickets: state.totalWickets,
      legalBalls: state.legalBalls,
      oversText: state.oversText,
      extras: {
        total: state.extrasTotal,
        wides: state.extrasWides,
        noBalls: state.extrasNoBalls,
        byes: state.extrasByes,
        legByes: state.extrasLegByes,
        penalty: state.extrasPenalty,
      },
      currentRunRate: state.currentRunRate,
      requiredRunRate: state.requiredRunRate,
      currentStrikerId: state.currentStrikerId,
      currentNonStrikerId: state.currentNonStrikerId,
      currentBowlerId: state.currentBowlerId,
      nextBallIsFreeHit: state.nextBallIsFreeHit,
      isCompleted: state.isCompleted,
      completionReason: state.completionReason,
      recentOverTokens: state.recentOverTokens,
    };
  }
}
