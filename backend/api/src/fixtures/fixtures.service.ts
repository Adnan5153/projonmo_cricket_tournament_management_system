import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InningsStatus, MatchStatus, Prisma, TossDecision, TournamentStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import type {
  CreateFixtureDto,
  RecordTossDto,
  SetPlayingXiDto,
  StartMatchDto,
  UpdateFixtureDto,
} from './dto/fixtures.dto';

@Injectable()
export class FixturesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    @Optional() private readonly realtime?: RealtimeService,
  ) {}

  async createFixture(tournamentId: string, dto: CreateFixtureDto) {
    if (dto.teamAId === dto.teamBId) {
      throw new BadRequestException('Team A and Team B must be different teams');
    }
    if (dto.powerplayOvers !== undefined && dto.powerplayOvers > dto.oversPerInnings) {
      throw new BadRequestException('Powerplay overs cannot exceed overs per innings');
    }
    if (dto.maxOversPerBowler !== undefined && dto.maxOversPerBowler > dto.oversPerInnings) {
      throw new BadRequestException('Max overs per bowler cannot exceed overs per innings');
    }

    const [stage, teams, group] = await Promise.all([
      this.prisma.tournamentStage.findFirst({
        where: { id: dto.stageId, tournamentId },
        select: { id: true },
      }),
      this.prisma.team.findMany({
        where: { tournamentId, id: { in: [dto.teamAId, dto.teamBId] } },
        select: { id: true },
      }),
      dto.groupId
        ? this.prisma.group.findFirst({
            where: { id: dto.groupId, tournamentId },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    if (!stage) {
      throw new BadRequestException('Stage does not belong to this tournament');
    }
    if (teams.length !== 2) {
      throw new BadRequestException('Both teams must belong to this tournament');
    }
    if (dto.groupId && !group) {
      throw new BadRequestException('Group does not belong to this tournament');
    }

    return this.prisma.match.create({
      data: {
        tournamentId,
        stageId: dto.stageId,
        groupId: dto.groupId,
        teamAId: dto.teamAId,
        teamBId: dto.teamBId,
        matchNumber: dto.matchNumber,
        venue: dto.venue.trim(),
        scheduledAt: new Date(dto.scheduledAt),
        oversPerInnings: dto.oversPerInnings,
        inningsCount: dto.inningsCount ?? 2,
        powerplayOvers: dto.powerplayOvers,
        maxOversPerBowler: dto.maxOversPerBowler,
        rulesJson: dto.rulesJson as Prisma.InputJsonValue | undefined,
        status: MatchStatus.UPCOMING,
      },
    });
  }

  async updateFixture(tournamentId: string, matchId: string, dto: UpdateFixtureDto) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournamentId },
      select: { id: true, status: true, oversPerInnings: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found in this tournament');
    }
    if (match.status === MatchStatus.COMPLETED) {
      throw new ConflictException('Completed matches cannot be rescheduled or modified here');
    }

    const overs = dto.oversPerInnings ?? match.oversPerInnings;
    if (dto.powerplayOvers !== undefined && dto.powerplayOvers > overs) {
      throw new BadRequestException('Powerplay overs cannot exceed overs per innings');
    }
    if (dto.maxOversPerBowler !== undefined && dto.maxOversPerBowler > overs) {
      throw new BadRequestException('Max overs per bowler cannot exceed overs per innings');
    }

    return this.prisma.match.update({
      where: { id: matchId },
      data: {
        ...(dto.venue !== undefined ? { venue: dto.venue.trim() } : {}),
        ...(dto.scheduledAt !== undefined ? { scheduledAt: new Date(dto.scheduledAt) } : {}),
        ...(dto.oversPerInnings !== undefined ? { oversPerInnings: dto.oversPerInnings } : {}),
        ...(dto.powerplayOvers !== undefined ? { powerplayOvers: dto.powerplayOvers } : {}),
        ...(dto.maxOversPerBowler !== undefined ? { maxOversPerBowler: dto.maxOversPerBowler } : {}),
        ...(dto.rulesJson !== undefined ? { rulesJson: dto.rulesJson as Prisma.InputJsonValue } : {}),
      },
    });
  }

  async listMatches(
    tournamentId: string,
    filters: { status?: MatchStatus; stageId?: string; groupId?: string },
    publicOnly = false,
  ) {
    if (publicOnly) {
      const pub = await this.prisma.tournament.findFirst({
        where: { id: tournamentId, isPublic: true },
        select: { id: true },
      });
      if (!pub) {
        throw new NotFoundException('Tournament not found');
      }
    }

    return this.prisma.match.findMany({
      where: {
        tournamentId,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.stageId ? { stageId: filters.stageId } : {}),
        ...(filters.groupId ? { groupId: filters.groupId } : {}),
      },
      orderBy: { scheduledAt: 'asc' },
      select: {
        id: true,
        tournamentId: true,
        matchNumber: true,
        venue: true,
        scheduledAt: true,
        oversPerInnings: true,
        powerplayOvers: true,
        maxOversPerBowler: true,
        status: true,
        stage: { select: { id: true, name: true, stageType: true } },
        group: { select: { id: true, name: true } },
        teamA: { select: { id: true, name: true, shortName: true, logoUrl: true, accentColor: true } },
        teamB: { select: { id: true, name: true, shortName: true, logoUrl: true, accentColor: true } },
        toss: { select: { winnerTeamId: true, decision: true, recordedAt: true } },
        innings: {
          orderBy: { inningsNumber: 'asc' },
          select: {
            id: true,
            inningsNumber: true,
            isSuperOver: true,
            battingTeamId: true,
            bowlingTeamId: true,
            openingBatter1Id: true,
            openingBatter2Id: true,
            openingBowlerId: true,
            maxOvers: true,
            targetRuns: true,
            totalRuns: true,
            totalWickets: true,
            legalBalls: true,
            extrasTotal: true,
            status: true,
          },
        },
        result: {
          select: {
            winnerTeamId: true,
            resultType: true,
            marginText: true,
          },
        },
      },
    });
  }

  async getPublicMatch(matchId: string) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournament: { isPublic: true } },
      select: {
        id: true,
        tournamentId: true,
        matchNumber: true,
        venue: true,
        scheduledAt: true,
        oversPerInnings: true,
        inningsCount: true,
        powerplayOvers: true,
        maxOversPerBowler: true,
        status: true,
        startedAt: true,
        completedAt: true,
        tournament: { select: { id: true, name: true, slug: true } },
        stage: { select: { id: true, name: true, stageType: true } },
        group: { select: { id: true, name: true } },
        teamA: { select: { id: true, name: true, shortName: true, logoUrl: true, accentColor: true } },
        teamB: { select: { id: true, name: true, shortName: true, logoUrl: true, accentColor: true } },
        toss: { select: { winnerTeamId: true, decision: true, recordedAt: true } },
        playingXi: {
          select: {
            teamId: true,
            battingOrder: true,
            isCaptain: true,
            isKeeper: true,
            player: { select: { id: true, fullName: true, fullNameBn: true, playingRole: true } },
          },
        },
        innings: {
          orderBy: { inningsNumber: 'asc' },
          select: {
            id: true,
            inningsNumber: true,
            isSuperOver: true,
            battingTeamId: true,
            bowlingTeamId: true,
            totalRuns: true,
            totalWickets: true,
            legalBalls: true,
            extrasTotal: true,
            extrasWides: true,
            extrasNoBalls: true,
            extrasByes: true,
            extrasLegByes: true,
            extrasPenalty: true,
            targetRuns: true,
            status: true,
            version: true,
          },
        },
        result: {
          select: {
            winnerTeamId: true,
            resultType: true,
            marginText: true,
            resolutionNote: true,
            playerOfTheMatch: { select: { id: true, fullName: true, fullNameBn: true } },
          },
        },
      },
    });
    if (!match) {
      throw new NotFoundException('Match not found');
    }
    return match;
  }

  async setPlayingXi(tournamentId: string, matchId: string, dto: SetPlayingXiDto) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournamentId },
      select: { id: true, teamAId: true, teamBId: true, status: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found in this tournament');
    }
    if (dto.teamId !== match.teamAId && dto.teamId !== match.teamBId) {
      throw new BadRequestException('Selected team is not playing in this match');
    }
    if (match.status === MatchStatus.COMPLETED) {
      throw new ConflictException('Cannot modify Playing XI of a completed match');
    }

    const playerIds = dto.players.map((p) => p.playerId);
    if (new Set(playerIds).size !== playerIds.length) {
      throw new BadRequestException('Duplicate players in Playing XI');
    }

    // Validate every player is active on THIS team's tournament roster
    const validRoster = await this.prisma.teamPlayer.findMany({
      where: {
        tournamentId,
        teamId: dto.teamId,
        playerId: { in: playerIds },
        isActive: true,
      },
      select: { playerId: true },
    });
    if (validRoster.length !== playerIds.length) {
      throw new BadRequestException('All Playing XI players must be active on the team roster');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.playingXiEntry.deleteMany({
        where: { matchId, teamId: dto.teamId },
      });
      await tx.playingXiEntry.createMany({
        data: dto.players.map((p) => ({
          tournamentId,
          matchId,
          teamId: dto.teamId,
          playerId: p.playerId,
          battingOrder: p.battingOrder,
          isCaptain: p.isCaptain ?? false,
          isKeeper: p.isKeeper ?? false,
        })),
      });
      return { matchId, teamId: dto.teamId, count: dto.players.length };
    });
  }

  async recordToss(tournamentId: string, matchId: string, dto: RecordTossDto) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournamentId },
      select: { id: true, teamAId: true, teamBId: true, status: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found in this tournament');
    }
    if (match.status !== MatchStatus.UPCOMING) {
      throw new ConflictException('Toss can only be recorded before the match starts');
    }
    if (dto.winnerTeamId !== match.teamAId && dto.winnerTeamId !== match.teamBId) {
      throw new BadRequestException('Toss winner must be one of the participating teams');
    }

    return this.prisma.toss.upsert({
      where: { matchId },
      update: { winnerTeamId: dto.winnerTeamId, decision: dto.decision, recordedAt: new Date() },
      create: {
        tournamentId,
        matchId,
        winnerTeamId: dto.winnerTeamId,
        decision: dto.decision,
      },
    });
  }

  // Strict pre-scoring gate (SoT §7): requires toss + valid openers + valid opening bowler
  async startMatch(
    tournamentId: string,
    matchId: string,
    dto: StartMatchDto,
    actor: AuthenticatedUser,
  ) {
    if (dto.openingBatter1Id === dto.openingBatter2Id) {
      throw new BadRequestException('Opening batters must be two different players');
    }

    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournamentId },
      include: { toss: true, tournament: { select: { status: true, isPublic: true } } },
    });
    if (!match) {
      throw new NotFoundException('Match not found in this tournament');
    }
    if (match.status !== MatchStatus.UPCOMING) {
      throw new ConflictException(`Match cannot be started from status ${match.status}`);
    }
    if (!match.toss) {
      throw new BadRequestException('Toss must be recorded before starting the match');
    }

    const otherTeamId =
      match.toss.winnerTeamId === match.teamAId ? match.teamBId : match.teamAId;
    const battingTeamId =
      match.toss.decision === TossDecision.BAT ? match.toss.winnerTeamId : otherTeamId;
    const bowlingTeamId = battingTeamId === match.teamAId ? match.teamBId : match.teamAId;

    // Validate openers belong to batting team roster & opening bowler belongs to bowling team roster
    const [batters, bowler] = await Promise.all([
      this.prisma.teamPlayer.findMany({
        where: {
          tournamentId,
          teamId: battingTeamId,
          playerId: { in: [dto.openingBatter1Id, dto.openingBatter2Id] },
          isActive: true,
        },
        select: { playerId: true },
      }),
      this.prisma.teamPlayer.findFirst({
        where: {
          tournamentId,
          teamId: bowlingTeamId,
          playerId: dto.openingBowlerId,
          isActive: true,
        },
        select: { playerId: true },
      }),
    ]);

    if (batters.length !== 2) {
      throw new BadRequestException('Both opening batters must belong to the batting team roster');
    }
    if (!bowler) {
      throw new BadRequestException('Opening bowler must belong to the bowling team roster');
    }

    const now = new Date();
    const started = await this.prisma.$transaction(async (tx) => {
      const updatedMatch = await tx.match.update({
        where: { id: matchId },
        data: {
          status: MatchStatus.LIVE,
          setupCompletedAt: now,
          startedAt: now,
        },
      });

      if (match.tournament.status === TournamentStatus.UPCOMING) {
        await tx.tournament.update({
          where: { id: tournamentId },
          data: { status: TournamentStatus.ONGOING },
        });
        await this.auditService.record(
          {
            tournamentId,
            matchId,
            actorUserId: actor.id,
            action: 'TOURNAMENT_STATUS_UPDATED',
            entityType: 'Tournament',
            entityId: tournamentId,
            beforeJson: { status: match.tournament.status, isPublic: match.tournament.isPublic },
            afterJson: { status: TournamentStatus.ONGOING, isPublic: match.tournament.isPublic },
            reason: 'Auto-transitioned to ONGOING when first match started',
          },
          tx,
        );
      }

      const innings = await tx.innings.create({
        data: {
          tournamentId,
          matchId,
          inningsNumber: 1,
          isSuperOver: false,
          battingTeamId,
          bowlingTeamId,
          openingBatter1Id: dto.openingBatter1Id,
          openingBatter2Id: dto.openingBatter2Id,
          openingBowlerId: dto.openingBowlerId,
          maxOvers: match.oversPerInnings,
          status: InningsStatus.IN_PROGRESS,
          startedAt: now,
        },
      });

      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: 'MATCH_STARTED',
          entityType: 'Match',
          entityId: matchId,
          afterJson: {
            inningsId: innings.id,
            battingTeamId,
            bowlingTeamId,
            openingBatter1Id: dto.openingBatter1Id,
            openingBatter2Id: dto.openingBatter2Id,
            openingBowlerId: dto.openingBowlerId,
          },
        },
        tx,
      );

      return { match: updatedMatch, innings };
    });

    // Post-commit WebSocket broadcasts (never inside DB transaction)
    this.realtime?.publish({
      eventType: 'match.status_changed',
      matchId,
      tournamentId,
      payload: { status: MatchStatus.LIVE },
    });
    this.realtime?.publish({
      eventType: 'innings.changed',
      matchId,
      tournamentId,
      payload: { inningsId: started.innings.id, inningsNumber: 1, status: InningsStatus.IN_PROGRESS },
    });

    return started;
  }
}
