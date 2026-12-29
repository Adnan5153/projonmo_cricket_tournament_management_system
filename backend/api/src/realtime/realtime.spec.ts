import type { Socket } from 'socket.io';
import type { PrismaService } from '../prisma/prisma.service';
import { MatchGateway } from './match.gateway';
import { RealtimeService } from './realtime.service';

describe('RealtimeService & MatchGateway', () => {
  it('emits monotonic ordered envelopes to match and tournament rooms', () => {
    const emit = jest.fn();
    const to = jest.fn().mockReturnThis();
    const server = { to, emit };

    const service = new RealtimeService();
    service.attachServer(server as never);

    const e1 = service.publish({
      eventType: 'delivery.recorded',
      matchId: 'm-1',
      tournamentId: 't-1',
      payload: { runs: 4 },
    });
    const e2 = service.publish({
      eventType: 'wicket.recorded',
      matchId: 'm-1',
      tournamentId: 't-1',
      payload: { type: 'BOWLED' },
    });
    const eOtherMatch = service.publish({
      eventType: 'match.status_changed',
      matchId: 'm-2',
      tournamentId: 't-1',
      payload: { status: 'LIVE' },
    });

    expect(e1.sequenceNo).toBe(1);
    expect(e2.sequenceNo).toBe(2);
    expect(eOtherMatch.sequenceNo).toBe(1); // isolated per match
    expect(e1.eventId).not.toBe(e2.eventId);
    expect(e1.occurredAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(to).toHaveBeenCalledWith('match:m-1');
    expect(to).toHaveBeenCalledWith('tournament:t-1');
    expect(emit).toHaveBeenCalledWith('delivery.recorded', e1);
  });

  it('rejects invalid UUIDs and non-public matches on anonymous subscribe', async () => {
    const prisma = {
      match: { findFirst: jest.fn().mockResolvedValue(null) },
      tournament: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const realtime = new RealtimeService();
    const gateway = new MatchGateway(realtime, prisma as unknown as PrismaService);
    const client = { join: jest.fn(), leave: jest.fn() } as unknown as Socket;

    await expect(gateway.handleMatchSubscribe(client, { matchId: 'not-a-uuid' })).resolves.toEqual({
      ok: false,
      error: 'Invalid matchId',
    });

    await expect(
      gateway.handleMatchSubscribe(client, { matchId: '11111111-1111-1111-1111-111111111111' }),
    ).resolves.toMatchObject({ ok: false });
    expect(client.join).not.toHaveBeenCalled();

    prisma.match.findFirst.mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      tournamentId: '22222222-2222-2222-2222-222222222222',
    });
    const ok = await gateway.handleMatchSubscribe(client, {
      matchId: '11111111-1111-1111-1111-111111111111',
    });
    expect(ok).toMatchObject({
      ok: true,
      room: 'match:11111111-1111-1111-1111-111111111111',
      snapshotUrl: '/api/v1/public/matches/11111111-1111-1111-1111-111111111111/scorecard',
    });
    expect(client.join).toHaveBeenCalledWith('match:11111111-1111-1111-1111-111111111111');
  });
});
