import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import type { AuditService } from '../audit/audit.service';
import { hashPassword, hashRefreshToken } from '../common/auth/password.util';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const jwtService = { signAsync: jest.fn().mockResolvedValue('signed-jwt') } as unknown as JwtService;
  const auditService = { record: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function createPrismaMock() {
    const tx = {
      refreshToken: { create: jest.fn().mockResolvedValue({ id: 'new-rt-id' }), update: jest.fn() },
      user: { update: jest.fn() },
    };
    return {
      user: { findUnique: jest.fn() },
      refreshToken: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      $transaction: jest.fn((cb: (client: typeof tx) => unknown) => cb(tx)),
      _tx: tx,
    };
  }

  it('logs in active admin and never exposes passwordHash', async () => {
    const passwordHash = await hashPassword('CorrectHorseBattery!1');
    const prisma = createPrismaMock();
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'admin@pcl.local',
      fullName: 'PCL Admin',
      passwordHash,
      role: UserRole.TOURNAMENT_ADMIN,
      status: UserStatus.ACTIVE,
    });

    const service = new AuthService(prisma as unknown as PrismaService, jwtService, auditService);
    const session = await service.login('Admin@PCL.local', 'CorrectHorseBattery!1');

    expect(session.accessToken).toBe('signed-jwt');
    expect(session.refreshToken.length).toBeGreaterThanOrEqual(48);
    expect(session.user).toEqual({
      id: 'user-1',
      email: 'admin@pcl.local',
      fullName: 'PCL Admin',
      role: UserRole.TOURNAMENT_ADMIN,
    });
    expect('passwordHash' in session.user).toBe(false);
    expect(prisma._tx.refreshToken.create).toHaveBeenCalledTimes(1);
  });

  it('rejects wrong password or suspended user with generic Invalid credentials', async () => {
    const passwordHash = await hashPassword('CorrectHorseBattery!1');
    const prisma = createPrismaMock();
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'admin@pcl.local',
      fullName: 'PCL Admin',
      passwordHash,
      role: UserRole.TOURNAMENT_ADMIN,
      status: UserStatus.ACTIVE,
    });

    const service = new AuthService(prisma as unknown as PrismaService, jwtService, auditService);
    await expect(service.login('admin@pcl.local', 'WrongPass')).rejects.toThrow(
      new UnauthorizedException('Invalid credentials'),
    );

    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'admin@pcl.local',
      fullName: 'PCL Admin',
      passwordHash,
      role: UserRole.TOURNAMENT_ADMIN,
      status: UserStatus.SUSPENDED,
    });
    await expect(service.login('admin@pcl.local', 'CorrectHorseBattery!1')).rejects.toThrow(
      new UnauthorizedException('Invalid credentials'),
    );
  });

  it('rotates a valid refresh token inside a transaction', async () => {
    const prisma = createPrismaMock();
    const raw = 'valid-refresh-token-value-1234567890';
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      tokenHash: hashRefreshToken(raw),
      familyId: 'fam-1',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user: {
        id: 'user-1',
        email: 'admin@pcl.local',
        fullName: 'PCL Admin',
        role: UserRole.SUPER_ADMIN,
        status: UserStatus.ACTIVE,
      },
    });

    const service = new AuthService(prisma as unknown as PrismaService, jwtService, auditService);
    const rotated = await service.refresh(raw);

    expect(rotated.accessToken).toBe('signed-jwt');
    expect(rotated.refreshToken).not.toBe(raw);
    expect(prisma._tx.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(prisma._tx.refreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'rt-1' },
        data: expect.objectContaining({ replacedBy: 'new-rt-id' }),
      }),
    );
  });

  it('revokes entire token family and audits when a revoked refresh token is reused', async () => {
    const prisma = createPrismaMock();
    const raw = 'reused-refresh-token-value-1234567890';
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-old',
      userId: 'user-1',
      tokenHash: hashRefreshToken(raw),
      familyId: 'fam-compromised',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(Date.now() - 10_000),
      user: {
        id: 'user-1',
        email: 'admin@pcl.local',
        fullName: 'PCL Admin',
        role: UserRole.TOURNAMENT_ADMIN,
        status: UserStatus.ACTIVE,
      },
    });

    const service = new AuthService(prisma as unknown as PrismaService, jwtService, auditService);
    await expect(service.refresh(raw)).rejects.toThrow(UnauthorizedException);

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { familyId: 'fam-compromised', revokedAt: null },
      }),
    );
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'REFRESH_TOKEN_REUSE_DETECTED' }),
    );
  });
});
