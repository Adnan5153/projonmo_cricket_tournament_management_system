import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from './realtime.service';
import { matchRoom, tournamentRoom } from './realtime.types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Read-only real-time gateway (`/live` namespace) using Socket.IO.
 * Scoring mutations are strictly forbidden over WebSockets and must go through
 * authenticated, validated, idempotent REST endpoints.
 */
@WebSocketGateway({
  namespace: '/live',
  cors: {
    origin: process.env.CORS_ALLOWED_ORIGINS
      ? process.env.CORS_ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
      : false,
    credentials: true,
  },
})
export class MatchGateway implements OnGatewayInit {
  private readonly logger = new Logger(MatchGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly prisma: PrismaService,
  ) {}

  afterInit(server: Server): void {
    this.realtimeService.attachServer(server);
    this.logger.log('WebSocket /live gateway initialized');
  }

  @SubscribeMessage('match.subscribe')
  async handleMatchSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { matchId?: string },
  ) {
    const matchId = body?.matchId;
    if (!matchId || !UUID_REGEX.test(matchId)) {
      return { ok: false, error: 'Invalid matchId' };
    }

    // Anonymous sockets may subscribe ONLY to published public matches
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, tournament: { isPublic: true } },
      select: { id: true, tournamentId: true },
    });
    if (!match) {
      return { ok: false, error: 'Match not available for public subscription' };
    }

    const room = matchRoom(matchId);
    await client.join(room);
    return {
      ok: true,
      room,
      latestSequenceNo: this.realtimeService.getLatestSequence(matchId),
      snapshotUrl: `/api/v1/public/matches/${matchId}/scorecard`,
    };
  }

  @SubscribeMessage('match.unsubscribe')
  async handleMatchUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { matchId?: string },
  ) {
    const matchId = body?.matchId;
    if (!matchId || !UUID_REGEX.test(matchId)) {
      return { ok: false, error: 'Invalid matchId' };
    }
    const room = matchRoom(matchId);
    await client.leave(room);
    return { ok: true, room };
  }

  @SubscribeMessage('tournament.subscribe')
  async handleTournamentSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { tournamentId?: string },
  ) {
    const tournamentId = body?.tournamentId;
    if (!tournamentId || !UUID_REGEX.test(tournamentId)) {
      return { ok: false, error: 'Invalid tournamentId' };
    }

    const tournament = await this.prisma.tournament.findFirst({
      where: { id: tournamentId, isPublic: true },
      select: { id: true },
    });
    if (!tournament) {
      return { ok: false, error: 'Tournament not available for public subscription' };
    }

    const room = tournamentRoom(tournamentId);
    await client.join(room);
    return {
      ok: true,
      room,
      snapshotUrl: `/api/v1/public/tournaments/${tournamentId}/matches`,
    };
  }

  @SubscribeMessage('tournament.unsubscribe')
  async handleTournamentUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { tournamentId?: string },
  ) {
    const tournamentId = body?.tournamentId;
    if (!tournamentId || !UUID_REGEX.test(tournamentId)) {
      return { ok: false, error: 'Invalid tournamentId' };
    }
    const room = tournamentRoom(tournamentId);
    await client.leave(room);
    return { ok: true, room };
  }
}
