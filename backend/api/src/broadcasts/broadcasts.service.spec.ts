import { ConflictException } from '@nestjs/common';
import { BroadcastStatus, UserRole } from '@prisma/client';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { UnconfiguredBroadcastProvider } from './broadcast-provider.port';
import { BroadcastsService } from './broadcasts.service';

describe('BroadcastsService', () => {
  const audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
  const actor = {
    id: 'ta-1',
    email: 'ta@pcl.local',
    fullName: 'Broadcaster',
    role: UserRole.TOURNAMENT_ADMIN,
  };

  beforeEach(() => jest.clearAllMocks());

  it('truthfully flags unconfigured provider and emits broadcast.status_changed', async () => {
    const tx = {
      broadcast: {
        create: jest.fn().mockResolvedValue({
          id: 'bc-1',
          provider: 'unconfigured',
          playbackUrl: null,
          status: BroadcastStatus.SCHEDULED,
        }),
      },
    };
    const prisma = {
      match: { findFirst: jest.fn().mockResolvedValue({ id: 'm-1' }) },
      broadcast: { findFirst: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn((cb: (c: typeof tx) => unknown) => cb(tx)),
    };
    const realtime = { publish: jest.fn() };

    const service = new BroadcastsService(
      prisma as unknown as PrismaService,
      audit,
      new UnconfiguredBroadcastProvider(),
      realtime as never,
    );

    const res = await service.startBroadcast('t-1', 'm-1', { title: 'Cam 1' }, actor);
    expect(res.liveStreamingConfigured).toBe(false);
    expect(res.status).toBe(BroadcastStatus.SCHEDULED);
    expect(realtime.publish).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'broadcast.status_changed', matchId: 'm-1' }),
    );
  });

  it('blocks starting a second live broadcast on the same match', async () => {
    const prisma = {
      match: { findFirst: jest.fn().mockResolvedValue({ id: 'm-1' }) },
      broadcast: { findFirst: jest.fn().mockResolvedValue({ id: 'bc-live' }) },
    };
    const service = new BroadcastsService(
      prisma as unknown as PrismaService,
      audit,
      new UnconfiguredBroadcastProvider(),
    );

    await expect(service.startBroadcast('t-1', 'm-1', {}, actor)).rejects.toThrow(
      ConflictException,
    );
  });
});
