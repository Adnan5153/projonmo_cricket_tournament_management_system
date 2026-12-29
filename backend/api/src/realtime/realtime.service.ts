import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Server } from 'socket.io';
import {
  matchRoom,
  tournamentRoom,
  type PclRealtimeEnvelope,
  type PclRealtimeEventType,
} from './realtime.types';

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);
  private server: Server | null = null;
  private readonly sequences = new Map<string, number>();

  attachServer(server: Server): void {
    this.server = server;
    this.logger.log('Socket.IO server attached to RealtimeService');
  }

  /**
   * Emits an authoritative post-commit event envelope to match and tournament rooms.
   * Clients deduplicate by `eventId`, detect gaps via `sequenceNo`, and fetch
   * the REST snapshot endpoint on reconnect or gap detection.
   */
  publish<TPayload = Record<string, unknown>>(params: {
    eventType: PclRealtimeEventType;
    matchId: string;
    tournamentId: string;
    payload: TPayload;
  }): PclRealtimeEnvelope<TPayload> {
    const nextSeq = (this.sequences.get(params.matchId) ?? 0) + 1;
    this.sequences.set(params.matchId, nextSeq);

    const envelope: PclRealtimeEnvelope<TPayload> = {
      eventId: randomUUID(),
      eventType: params.eventType,
      matchId: params.matchId,
      tournamentId: params.tournamentId,
      sequenceNo: nextSeq,
      occurredAt: new Date().toISOString(),
      payload: params.payload,
    };

    if (this.server) {
      this.server
        .to(matchRoom(params.matchId))
        .to(tournamentRoom(params.tournamentId))
        .emit(params.eventType, envelope);
    }

    return envelope;
  }

  getLatestSequence(matchId: string): number {
    return this.sequences.get(matchId) ?? 0;
  }
}
