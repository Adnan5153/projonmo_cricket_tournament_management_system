import { BadRequestException } from '@nestjs/common';
import { MatchStatus, TossDecision, TournamentStatus, UserRole } from '@prisma/client';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { FixturesService } from './fixtures.service';

describe('FixturesService (Isolation & Pre-Scoring Setup Gate)', () => {
  const auditService = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
  const actor = {
    id: 'ta-1',
    email: 'ta@pcl.local',
    fullName: 'TA',
    role: UserRole.TOURNAMENT_ADMIN,
  };

  beforeEach(() => jest.clearAllMocks());

  it('rejects fixture where Team A equals Team B or teams span tournaments', async () => {
    const prisma = {
      tournamentStage: { findFirst: jest.fn().mockResolvedValue({ id: 'st-1' }) },
      team: { findMany: jest.fn().mockResolvedValue([{ id: 'team-a' }]) },
    };
    const service = new FixturesService(prisma as unknown as PrismaService, auditService);

    await expect(
      service.createFixture('t-1', {
        stageId: 'st-1',
        teamAId: 'team-a',
        teamBId: 'team-a',
        venue: 'Stadium',
        scheduledAt: '2026-12-30T10:00:00.000Z',
        oversPerInnings: 20,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createFixture('t-1', {
        stageId: 'st-1',
        teamAId: 'team-a',
        teamBId: 'team-other-tournament',
        venue: 'Stadium',
        scheduledAt: '2026-12-30T10:00:00.000Z',
        oversPerInnings: 20,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks starting a match before toss is recorded', async () => {
    const prisma = {
      match: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'm-1',
          teamAId: 'team-a',
          teamBId: 'team-b',
          status: MatchStatus.UPCOMING,
          oversPerInnings: 20,
          toss: null,
        }),
      },
    };
    const service = new FixturesService(prisma as unknown as PrismaService, auditService);

    await expect(
      service.startMatch(
        't-1',
        'm-1',
        { openingBatter1Id: 'p1', openingBatter2Id: 'p2', openingBowlerId: 'p3' },
        actor,
      ),
    ).rejects.toThrow(/Toss must be recorded/);
  });

  it('blocks starting match with opener not on batting team and succeeds with valid setup', async () => {
    const tx = {
      match: { update: jest.fn().mockResolvedValue({ id: 'm-1', status: MatchStatus.LIVE }) },
      tournament: { update: jest.fn().mockResolvedValue({ id: 't-1', status: TournamentStatus.ONGOING }) },
      innings: { create: jest.fn().mockResolvedValue({ id: 'inn-1', inningsNumber: 1 }) },
    };
    const prisma = {
      match: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'm-1',
          teamAId: 'team-a',
          teamBId: 'team-b',
          status: MatchStatus.UPCOMING,
          oversPerInnings: 20,
          toss: { winnerTeamId: 'team-a', decision: TossDecision.BAT },
          tournament: { status: TournamentStatus.UPCOMING, isPublic: false },
        }),
      },
      teamPlayer: {
        findMany: jest.fn().mockResolvedValueOnce([{ playerId: 'p1' }]), // missing second batter
        findFirst: jest.fn().mockResolvedValue({ playerId: 'p3' }),
      },
      $transaction: jest.fn((cb: (c: typeof tx) => unknown) => cb(tx)),
    };
    const service = new FixturesService(prisma as unknown as PrismaService, auditService);

    await expect(
      service.startMatch(
        't-1',
        'm-1',
        { openingBatter1Id: 'p1', openingBatter2Id: 'wrong-team-player', openingBowlerId: 'p3' },
        actor,
      ),
    ).rejects.toThrow(/opening batters/i);

    prisma.teamPlayer.findMany.mockResolvedValueOnce([{ playerId: 'p1' }, { playerId: 'p2' }]);
    const started = await service.startMatch(
      't-1',
      'm-1',
      { openingBatter1Id: 'p1', openingBatter2Id: 'p2', openingBowlerId: 'p3' },
      actor,
    );

    expect(started.match.status).toBe(MatchStatus.LIVE);
    expect(started.innings.inningsNumber).toBe(1);
    expect(tx.tournament.update).toHaveBeenCalledWith({
      where: { id: 't-1' },
      data: { status: TournamentStatus.ONGOING },
    });
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'TOURNAMENT_STATUS_UPDATED', entityId: 't-1' }),
      tx,
    );
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'MATCH_STARTED', matchId: 'm-1' }),
      tx,
    );
  });
});
