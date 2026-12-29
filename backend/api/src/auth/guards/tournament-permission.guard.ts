import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { REQUIRED_PERMISSION_KEY } from '../../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../../common/auth/auth.types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TournamentPermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<string>(
      REQUIRED_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<
      Request & { user?: AuthenticatedUser; resolvedTournamentId?: string }
    >();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    // Super Admin has platform-wide authority
    if (user.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    // Prefer route param or server-resolved tournament ID — never blindly trust client body
    const tournamentId = request.resolvedTournamentId ?? request.params?.tournamentId;
    if (!tournamentId || typeof tournamentId !== 'string') {
      throw new BadRequestException('Tournament scope could not be resolved');
    }

    const assignment = await this.prisma.tournamentAdminAssignment.findUnique({
      where: {
        tournamentId_userId: {
          tournamentId,
          userId: user.id,
        },
      },
      include: {
        permissions: {
          include: {
            permission: { select: { key: true } },
          },
        },
      },
    });

    if (!assignment || !assignment.isActive) {
      throw new ForbiddenException('Not assigned to this tournament');
    }

    if (requiredPermission) {
      const granted = assignment.permissions.some(
        (entry) => entry.permission.key === requiredPermission,
      );
      if (!granted) {
        throw new ForbiddenException(`Missing permission: ${requiredPermission}`);
      }
    }

    return true;
  }
}
