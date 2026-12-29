import { BadRequestException } from '@nestjs/common';
import { InningsStatus, MatchStatus, UserRole } from '@prisma/client';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ScoringService } from './scoring.service';

describe('ScoringService (Idempotency & Bowler Rules)', () => {
  const auditService = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
  const actor = {
    id: 'ta-1',
    email: 'ta@pcl.local',
    fullName: 'Scorer',
    role: UserRole.TOURNAMENT_ADMIN,
  };

  beforeEach(() => jest.clearAllMocks());

  it('returns existing confirmed state without duplicating when idempotencyKey repeats', async () => {
    const tx = {
      innings: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'inn-1',
          matchId: 'm-1',
          tournamentId: 't-1',
          maxOvers: 20,
          targetRuns: null,
          openingBatter1Id: 'b1',
          openingBatter2Id: 'b2',
          openingBowlerId: 'bw1',
          status: InningsStatus.IN_PROGRESS,
          match: { status: MatchStatus.LIVE, maxOversPerBowler: 4, rulesJson: {} },
          deliveries: [
            {
              id: 'del-1',
              sequenceNo: 1,
              strikerId: 'b1',
              nonStrikerId: 'b2',
              bowlerId: 'bw1',
              runsOffBat: 4,
              extraType: null,
              extraRuns: 0,
              isVoided: false,
              wicket: null,
            },
          ],
          manualAdjustments: [],
        }),
      },
      delivery: {
        findUnique: jest.fn().mockResolvedValue({ id: 'del-1' }),
        create: jest.fn(),
      },
    };
    const prisma = { $transaction: jest.fn((cb: (c: typeof tx) => unknown) => cb(tx)) };
    const realtime = { publish: jest.fn() };
    const service = new ScoringService(
      prisma as unknown as PrismaService,
      auditService,
      realtime as never,
    );

    const res = await service.recordDelivery(
      't-1',
      'm-1',
      'inn-1',
      {
        idempotencyKey: 'ball-001-key',
        strikerId: 'b1',
        nonStrikerId: 'b2',
        bowlerId: 'bw1',
        runsOffBat: 4,
        extraRuns: 0,
      },
      actor,
    );

    expect(res.duplicate).toBe(true);
    expect(res.state.totalRuns).toBe(4);
    expect(tx.delivery.create).not.toHaveBeenCalled();
    expect(realtime.publish).not.toHaveBeenCalled();
  });

  it('prevents same bowler from bowling consecutive overs', async () => {
    const over1 = Array.from({ length: 6 }, (_, i) => ({
      id: `d-${i + 1}`,
      sequenceNo: i + 1,
      strikerId: 'b1',
      nonStrikerId: 'b2',
      bowlerId: 'bw1',
      runsOffBat: 0,
      extraType: null,
      extraRuns: 0,
      isVoided: false,
      wicket: null,
    }));

    const tx = {
      innings: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'inn-1',
          matchId: 'm-1',
          tournamentId: 't-1',
          maxOvers: 20,
          targetRuns: null,
          openingBatter1Id: 'b1',
          openingBatter2Id: 'b2',
          openingBowlerId: 'bw1',
          status: InningsStatus.IN_PROGRESS,
          match: { status: MatchStatus.LIVE, maxOversPerBowler: 4, rulesJson: {} },
          deliveries: over1,
          manualAdjustments: [],
        }),
      },
      delivery: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn() },
    };
    const prisma = { $transaction: jest.fn((cb: (c: typeof tx) => unknown) => cb(tx)) };
    const service = new ScoringService(prisma as unknown as PrismaService, auditService);

    await expect(
      service.recordDelivery(
        't-1',
        'm-1',
        'inn-1',
        {
          idempotencyKey: 'ball-007-key',
          strikerId: 'b2',
          nonStrikerId: 'b1',
          bowlerId: 'bw1',
          runsOffBat: 1,
          extraRuns: 0,
        },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
