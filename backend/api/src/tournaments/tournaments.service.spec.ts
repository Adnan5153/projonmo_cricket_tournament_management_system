import { ConflictException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { TournamentsService } from './tournaments.service';

describe('TournamentsService', () => {
  const auditService = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

  beforeEach(() => jest.clearAllMocks());

  it('creates tournament with default stages and audit log', async () => {
    const tx = {
      tournament: {
        create: jest.fn().mockResolvedValue({
          id: 't-1',
          name: 'PCL 2026',
          slug: 'pcl-2026',
          status: 'UPCOMING',
        }),
      },
      tournamentStage: { createMany: jest.fn().mockResolvedValue({ count: 3 }) },
    };
    const prisma = {
      tournament: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn((cb: (c: typeof tx) => unknown) => cb(tx)),
    };

    const service = new TournamentsService(prisma as unknown as PrismaService, auditService);
    const created = await service.create(
      { name: 'PCL 2026', slug: 'pcl-2026' },
      { id: 'sa-1', email: 'sa@pcl.local', fullName: 'Super Admin', role: UserRole.SUPER_ADMIN },
    );

    expect(created.id).toBe('t-1');
    expect(tx.tournamentStage.createMany).toHaveBeenCalledTimes(1);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'TOURNAMENT_CREATED', tournamentId: 't-1' }),
      tx,
    );
  });

  it('rejects duplicate slug and scopes Tournament Admin listing to assigned tournaments', async () => {
    const prisma = {
      tournament: {
        findUnique: jest.fn().mockResolvedValue({ id: 't-dup' }),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const service = new TournamentsService(prisma as unknown as PrismaService, auditService);

    await expect(
      service.create(
        { name: 'PCL Dup', slug: 'pcl-2026' },
        { id: 'sa-1', email: 'sa@pcl.local', fullName: 'SA', role: UserRole.SUPER_ADMIN },
      ),
    ).rejects.toThrow(ConflictException);

    await service.listForActor({
      id: 'ta-1',
      email: 'ta@pcl.local',
      fullName: 'TA',
      role: UserRole.TOURNAMENT_ADMIN,
    });
    expect(prisma.tournament.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { adminAssignments: { some: { userId: 'ta-1', isActive: true } } },
      }),
    );
  });
});
