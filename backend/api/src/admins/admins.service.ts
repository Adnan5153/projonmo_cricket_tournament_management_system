import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { hashPassword } from '../common/auth/password.util';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AssignTournamentPermissionsDto,
  CreateAdminDto,
  UpdateAdminStatusDto,
} from './dto/admins.dto';

const SAFE_ADMIN_SELECT = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class AdminsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createTournamentAdmin(dto: CreateAdminDto, actor: AuthenticatedUser) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An administrator with that email already exists');
    }

    const passwordHash = await hashPassword(dto.password);

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          fullName: dto.fullName.trim(),
          passwordHash,
          role: UserRole.TOURNAMENT_ADMIN,
          status: UserStatus.ACTIVE,
        },
        select: SAFE_ADMIN_SELECT,
      });

      await this.auditService.record(
        {
          actorUserId: actor.id,
          action: 'ADMIN_CREATED',
          entityType: 'User',
          entityId: created.id,
          afterJson: { email: created.email, role: created.role, status: created.status },
        },
        tx,
      );

      return created;
    });
  }

  async listAdmins() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        ...SAFE_ADMIN_SELECT,
        tournamentAssignments: {
          select: {
            id: true,
            tournamentId: true,
            isActive: true,
            permissions: {
              select: { permission: { select: { key: true } } },
            },
          },
        },
      },
    });
  }

  async updateStatus(userId: string, dto: UpdateAdminStatusDto, actor: AuthenticatedUser) {
    if (userId === actor.id && dto.status !== UserStatus.ACTIVE) {
      throw new BadRequestException('Cannot suspend or deactivate your own active account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_ADMIN_SELECT,
    });
    if (!target) {
      throw new NotFoundException('Administrator not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { status: dto.status },
        select: SAFE_ADMIN_SELECT,
      });

      // Immediately revoke active refresh tokens when admin is suspended/deactivated
      if (dto.status !== UserStatus.ACTIVE) {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await this.auditService.record(
        {
          actorUserId: actor.id,
          action: 'ADMIN_STATUS_UPDATED',
          entityType: 'User',
          entityId: userId,
          reason: dto.reason,
          beforeJson: { status: target.status },
          afterJson: { status: updated.status },
        },
        tx,
      );

      return updated;
    });
  }

  async listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: { key: 'asc' },
      select: { id: true, key: true, description: true },
    });
  }

  async assignTournamentPermissions(
    tournamentId: string,
    userId: string,
    dto: AssignTournamentPermissionsDto,
    actor: AuthenticatedUser,
  ) {
    const [tournament, user, permissions] = await Promise.all([
      this.prisma.tournament.findUnique({ where: { id: tournamentId }, select: { id: true } }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
      }),
      this.prisma.permission.findMany({
        where: { key: { in: dto.permissionKeys } },
        select: { id: true, key: true },
      }),
    ]);

    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }
    if (!user) {
      throw new NotFoundException('Administrator not found');
    }
    if (user.role !== UserRole.TOURNAMENT_ADMIN) {
      throw new BadRequestException('Tournament assignments apply only to Tournament Admins');
    }

    if (permissions.length !== dto.permissionKeys.length) {
      const foundKeys = new Set(permissions.map((p) => p.key));
      const unknown = dto.permissionKeys.filter((k) => !foundKeys.has(k));
      throw new BadRequestException(`Unknown permission keys: ${unknown.join(', ')}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const previous = await tx.tournamentAdminAssignment.findUnique({
        where: { tournamentId_userId: { tournamentId, userId } },
        include: {
          permissions: { include: { permission: { select: { key: true } } } },
        },
      });

      const assignment = await tx.tournamentAdminAssignment.upsert({
        where: { tournamentId_userId: { tournamentId, userId } },
        update: { isActive: dto.isActive, assignedByUserId: actor.id },
        create: {
          tournamentId,
          userId,
          isActive: dto.isActive,
          assignedByUserId: actor.id,
        },
      });

      await tx.adminPermissionAssignment.deleteMany({
        where: { assignmentId: assignment.id },
      });

      if (permissions.length > 0) {
        await tx.adminPermissionAssignment.createMany({
          data: permissions.map((p) => ({
            assignmentId: assignment.id,
            permissionId: p.id,
          })),
        });
      }

      await this.auditService.record(
        {
          tournamentId,
          actorUserId: actor.id,
          action: 'TOURNAMENT_PERMISSIONS_UPDATED',
          entityType: 'TournamentAdminAssignment',
          entityId: assignment.id,
          reason: dto.reason,
          beforeJson: previous
            ? {
                isActive: previous.isActive,
                permissionKeys: previous.permissions.map((p) => p.permission.key),
              }
            : undefined,
          afterJson: {
            isActive: dto.isActive,
            permissionKeys: dto.permissionKeys,
          },
        },
        tx,
      );

      return {
        assignmentId: assignment.id,
        tournamentId,
        userId,
        isActive: dto.isActive,
        permissionKeys: dto.permissionKeys,
      };
    });
  }
}
