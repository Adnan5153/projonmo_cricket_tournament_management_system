import { BadRequestException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { GroupsService } from './groups.service';

describe('GroupsService (Cross-Tournament Isolation & Manual Qualification)', () => {
  const auditService = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

  beforeEach(() => jest.clearAllMocks());

  it('rejects assigning a team from another tournament into a group', async () => {
    const prisma = {
      group: { findFirst: jest.fn().mockResolvedValue({ id: 'g-1' }) },
      team: { findMany: jest.fn().mockResolvedValue([{ id: 'team-a' }]) }, // only 1 of 2 matched tournament
    };
    const service = new GroupsService(prisma as unknown as PrismaService, auditService);

    await expect(
      service.setGroupTeams('t-1', 'g-1', { teamIds: ['team-a', 'team-from-other-t'] }),
    ).rejects.toThrow(BadRequestException);
  });

  it('records audited manual qualification only for teams inside the tournament', async () => {
    const tx = {
      qualificationSelection: {
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    const prisma = {
      tournamentStage: { findFirst: jest.fn().mockResolvedValue({ id: 'st-ko', name: 'Knockout' }) },
      team: { findMany: jest.fn().mockResolvedValue([{ id: 'team-1' }, { id: 'team-2' }]) },
      $transaction: jest.fn((cb: (c: typeof tx) => unknown) => cb(tx)),
    };
    const service = new GroupsService(prisma as unknown as PrismaService, auditService);

    const res = await service.setManualQualifications(
      't-1',
      { targetStageId: 'st-ko', teamIds: ['team-1', 'team-2'], notes: 'Top 2 Group A' },
      { id: 'ta-1', email: 'ta@pcl.local', fullName: 'TA', role: UserRole.TOURNAMENT_ADMIN },
    );

    expect(res.qualifiedTeamIds).toEqual(['team-1', 'team-2']);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'MANUAL_QUALIFICATION_UPDATED', tournamentId: 't-1' }),
      tx,
    );
  });
});
