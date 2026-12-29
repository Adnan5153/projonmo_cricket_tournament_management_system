import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { BroadcastStatus, ReplayStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import {
  BROADCAST_PROVIDER,
  type BroadcastProviderPort,
} from './broadcast-provider.port';
import type { AttachReplayDto, EndBroadcastDto, StartBroadcastDto } from './dto/broadcasts.dto';

@Injectable()
export class BroadcastsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    @Inject(BROADCAST_PROVIDER) private readonly provider: BroadcastProviderPort,
    @Optional() private readonly realtime?: RealtimeService,
  ) {}

  async startBroadcast(
    tournamentId: string,
    matchId: string,
    dto: StartBroadcastDto,
    actor: AuthenticatedUser,
  ) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournamentId },
      select: { id: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found in this tournament');
    }

    const active = await this.prisma.broadcast.findFirst({
      where: { matchId, status: BroadcastStatus.LIVE },
      select: { id: true },
    });
    if (active) {
      throw new ConflictException('A live broadcast is already active for this match');
    }

    const session = await this.provider.createStream({ matchId, title: dto.title });
    const created = await this.prisma.$transaction(async (tx) => {
      const broadcast = await tx.broadcast.create({
        data: {
          matchId,
          startedByUserId: actor.id,
          provider: session.provider,
          providerStreamId: session.providerStreamId,
          playbackUrl: session.playbackUrl,
          status: session.liveStreamingConfigured
            ? BroadcastStatus.LIVE
            : BroadcastStatus.SCHEDULED,
          startedAt: session.liveStreamingConfigured ? new Date() : null,
        },
      });
      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: 'BROADCAST_REQUESTED',
          entityType: 'Broadcast',
          entityId: broadcast.id,
          afterJson: {
            provider: session.provider,
            status: broadcast.status,
            liveStreamingConfigured: session.liveStreamingConfigured,
          },
        },
        tx,
      );
      return broadcast;
    });

    this.realtime?.publish({
      eventType: 'broadcast.status_changed',
      matchId,
      tournamentId,
      payload: {
        broadcastId: created.id,
        status: created.status,
        playbackUrl: created.playbackUrl,
        liveStreamingConfigured: session.liveStreamingConfigured,
      },
    });

    return {
      ...created,
      liveStreamingConfigured: session.liveStreamingConfigured,
      note: session.liveStreamingConfigured
        ? undefined
        : 'Streaming provider is TBD/unconfigured; metadata persisted without active media ingest.',
    };
  }

  async endBroadcast(
    tournamentId: string,
    matchId: string,
    broadcastId: string,
    dto: EndBroadcastDto,
    actor: AuthenticatedUser,
  ) {
    const broadcast = await this.prisma.broadcast.findFirst({
      where: { id: broadcastId, matchId, match: { tournamentId } },
    });
    if (!broadcast) {
      throw new NotFoundException('Broadcast not found in this match/tournament');
    }
    if (broadcast.status === BroadcastStatus.ENDED) {
      throw new ConflictException('Broadcast already ended');
    }

    await this.provider.endStream({ providerStreamId: broadcast.providerStreamId });

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.broadcast.update({
        where: { id: broadcastId },
        data: { status: BroadcastStatus.ENDED, endedAt: new Date() },
      });

      const replay = dto.replayProviderAssetId
        ? await tx.replay.create({
            data: {
              broadcastId,
              providerAssetId: dto.replayProviderAssetId,
              status: ReplayStatus.PROCESSING,
            },
          })
        : null;

      await this.auditService.record(
        {
          tournamentId,
          matchId,
          actorUserId: actor.id,
          action: 'BROADCAST_ENDED',
          entityType: 'Broadcast',
          entityId: broadcastId,
          afterJson: { status: BroadcastStatus.ENDED, replayId: replay?.id ?? null },
        },
        tx,
      );

      return { broadcast: updated, replay };
    });

    this.realtime?.publish({
      eventType: 'broadcast.status_changed',
      matchId,
      tournamentId,
      payload: {
        broadcastId,
        status: BroadcastStatus.ENDED,
        replayId: result.replay?.id ?? null,
      },
    });

    return result;
  }

  async attachReplay(
    tournamentId: string,
    matchId: string,
    broadcastId: string,
    dto: AttachReplayDto,
  ) {
    const broadcast = await this.prisma.broadcast.findFirst({
      where: { id: broadcastId, matchId, match: { tournamentId } },
      select: { id: true },
    });
    if (!broadcast) {
      throw new NotFoundException('Broadcast not found in this match/tournament');
    }

    const status = dto.status ?? ReplayStatus.PROCESSING;
    return this.prisma.replay.create({
      data: {
        broadcastId,
        providerAssetId: dto.providerAssetId,
        playbackUrl: dto.playbackUrl ?? null,
        durationSeconds: dto.durationSeconds ?? null,
        status,
        availableAt: status === ReplayStatus.READY ? new Date() : null,
      },
    });
  }

  async getPublicBroadcasts(matchId: string) {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournament: { isPublic: true } },
      select: { id: true },
    });
    if (!match) {
      throw new NotFoundException('Match not found');
    }

    return this.prisma.broadcast.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        provider: true,
        playbackUrl: true,
        status: true,
        startedAt: true,
        endedAt: true,
        replays: {
          where: { status: { in: [ReplayStatus.READY, ReplayStatus.PROCESSING] } },
          select: {
            id: true,
            playbackUrl: true,
            durationSeconds: true,
            status: true,
            availableAt: true,
          },
        },
      },
    });
  }
}
