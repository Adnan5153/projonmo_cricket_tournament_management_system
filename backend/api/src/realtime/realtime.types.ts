export type PclRealtimeEventType =
  | 'match.status_changed'
  | 'delivery.recorded'
  | 'delivery.corrected'
  | 'innings.changed'
  | 'wicket.recorded'
  | 'commentary.published'
  | 'match.finalized'
  | 'broadcast.status_changed';

export interface PclRealtimeEnvelope<TPayload = Record<string, unknown>> {
  eventId: string;
  eventType: PclRealtimeEventType;
  matchId: string;
  tournamentId: string;
  sequenceNo: number;
  occurredAt: string;
  payload: TPayload;
}

export function matchRoom(matchId: string): string {
  return `match:${matchId}`;
}

export function tournamentRoom(tournamentId: string): string {
  return `tournament:${tournamentId}`;
}
