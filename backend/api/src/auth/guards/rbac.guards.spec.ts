import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';
import { RolesGuard } from './roles.guard';
import { TournamentPermissionGuard } from './tournament-permission.guard';

function makeContext(req: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('blocks unauthenticated and wrong-role access', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([UserRole.SUPER_ADMIN]) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(makeContext({}))).toThrow(UnauthorizedException);
    expect(() =>
      guard.canActivate(makeContext({ user: { id: 'u1', role: UserRole.TOURNAMENT_ADMIN } })),
    ).toThrow(ForbiddenException);
    expect(
      guard.canActivate(makeContext({ user: { id: 'u0', role: UserRole.SUPER_ADMIN } })),
    ).toBe(true);
  });
});

describe('TournamentPermissionGuard', () => {
  const prisma = { tournamentAdminAssignment: { findUnique: jest.fn() } };
  const reflector = { getAllAndOverride: jest.fn() } as unknown as Reflector;
  const guard = new TournamentPermissionGuard(reflector, prisma as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it('allows SUPER_ADMIN without assignment lookup', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue('scoring.record');
    await expect(
      guard.canActivate(
        makeContext({
          user: { id: 'sa-1', role: UserRole.SUPER_ADMIN },
          params: { tournamentId: 't-1' },
        }),
      ),
    ).resolves.toBe(true);
    expect(prisma.tournamentAdminAssignment.findUnique).not.toHaveBeenCalled();
  });

  it('rejects missing tournament scope, unassigned admin, and inactive assignment', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue('scoring.record');
    await expect(
      guard.canActivate(
        makeContext({ user: { id: 'ta-1', role: UserRole.TOURNAMENT_ADMIN }, params: {} }),
      ),
    ).rejects.toThrow(BadRequestException);

    prisma.tournamentAdminAssignment.findUnique.mockResolvedValue(null);
    await expect(
      guard.canActivate(
        makeContext({
          user: { id: 'ta-1', role: UserRole.TOURNAMENT_ADMIN },
          params: { tournamentId: 't-other' },
        }),
      ),
    ).rejects.toThrow(ForbiddenException);

    prisma.tournamentAdminAssignment.findUnique.mockResolvedValue({
      isActive: false,
      permissions: [{ permission: { key: 'scoring.record' } }],
    });
    await expect(
      guard.canActivate(
        makeContext({
          user: { id: 'ta-1', role: UserRole.TOURNAMENT_ADMIN },
          params: { tournamentId: 't-1' },
        }),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('enforces granular permission for active assigned Tournament Admin', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue('delivery.correct');
    prisma.tournamentAdminAssignment.findUnique.mockResolvedValue({
      isActive: true,
      permissions: [{ permission: { key: 'scoring.record' } }],
    });
    await expect(
      guard.canActivate(
        makeContext({
          user: { id: 'ta-1', role: UserRole.TOURNAMENT_ADMIN },
          params: { tournamentId: 't-1' },
        }),
      ),
    ).rejects.toThrow(ForbiddenException);

    prisma.tournamentAdminAssignment.findUnique.mockResolvedValue({
      isActive: true,
      permissions: [{ permission: { key: 'delivery.correct' } }],
    });
    await expect(
      guard.canActivate(
        makeContext({
          user: { id: 'ta-1', role: UserRole.TOURNAMENT_ADMIN },
          params: { tournamentId: 't-1' },
        }),
      ),
    ).resolves.toBe(true);
  });
});
