import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import type { AccessTokenPayload, AuthenticatedUser } from '../common/auth/auth.types';
import {
  generateOpaqueToken,
  hashRefreshToken,
  verifyPassword,
} from '../common/auth/password.util';
import { PrismaService } from '../prisma/prisma.service';

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  private readonly accessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS) || 900;
  private readonly refreshTtlDays = Number(process.env.JWT_REFRESH_TTL_DAYS) || 7;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async login(email: string, password: string): Promise<AuthSessionResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        fullName: true,
        passwordHash: true,
        role: true,
        status: true,
      },
    });

    // Always use generic error message to prevent user enumeration
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await verifyPassword(user.passwordHash, password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const familyId = randomUUID();
    const rawRefresh = generateOpaqueToken();
    const refreshHash = hashRefreshToken(rawRefresh);
    const expiresAt = this.computeRefreshExpiry();

    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: refreshHash,
          familyId,
          expiresAt,
        },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });
    });

    const safeUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    const accessToken = await this.signAccessToken(safeUser);
    return {
      accessToken,
      refreshToken: rawRefresh,
      expiresInSeconds: this.accessTtlSeconds,
      user: safeUser,
    };
  }

  async refresh(rawRefreshToken: string): Promise<AuthSessionResponse> {
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            status: true,
          },
        },
      },
    });

    if (!existing) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse detection: revoked token presented again compromises the entire family
    if (existing.revokedAt !== null) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.auditService.record({
        actorUserId: existing.userId,
        action: 'REFRESH_TOKEN_REUSE_DETECTED',
        entityType: 'RefreshToken',
        entityId: existing.id,
        reason: 'Revoked refresh token reused; token family invalidated',
      });
      throw new UnauthorizedException('Refresh token revoked');
    }

    if (existing.expiresAt.getTime() <= Date.now()) {
      await this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token expired');
    }

    if (existing.user.status !== UserStatus.ACTIVE) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Account is not active');
    }

    const nextRawToken = generateOpaqueToken();
    const nextHash = hashRefreshToken(nextRawToken);
    const nextExpiry = this.computeRefreshExpiry();

    await this.prisma.$transaction(async (tx) => {
      const created = await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: nextHash,
          familyId: existing.familyId,
          expiresAt: nextExpiry,
        },
      });
      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date(), replacedBy: created.id },
      });
    });

    const safeUser: AuthenticatedUser = {
      id: existing.user.id,
      email: existing.user.email,
      fullName: existing.user.fullName,
      role: existing.user.role,
    };

    const accessToken = await this.signAccessToken(safeUser);
    return {
      accessToken,
      refreshToken: nextRawToken,
      expiresInSeconds: this.accessTtlSeconds,
      user: safeUser,
    };
  }

  async logout(userId: string | undefined, rawRefreshToken?: string): Promise<{ success: true }> {
    if (rawRefreshToken) {
      const tokenHash = hashRefreshToken(rawRefreshToken);
      const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
      if (token && (!userId || token.userId === userId)) {
        await this.prisma.refreshToken.updateMany({
          where: { familyId: token.familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    } else if (userId) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { success: true };
  }

  private async signAccessToken(user: AuthenticatedUser): Promise<string> {
    const payload: AccessTokenPayload = {
      sub: user.id,
      role: user.role,
      typ: 'access',
    };
    return this.jwtService.signAsync(payload, {
      expiresIn: this.accessTtlSeconds,
    });
  }

  private computeRefreshExpiry(): Date {
    return new Date(Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000);
  }
}
