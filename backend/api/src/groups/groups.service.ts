import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateGroupDto,
  CreateStageDto,
  ManualQualificationDto,
  SetGroupTeamsDto,
} from './dto/groups.dto';

@Injectable()
export class GroupsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createStage(tournamentId: string, dto: CreateStageDto) {
    return this.prisma.tournamentStage.create({
      data: {
        tournamentId,
        name: dto.name.trim(),
        stageType: dto.stageType,
        displayOrder: dto.displayOrder,
      },
    });
  }

  async createGroup(tournamentId: string, dto: CreateGroupDto) {
    const stage = await this.prisma.tournamentStage.findFirst({
      where: { id: dto.stageId, tournamentId },
      select: { id: true },
    });
    if (!stage) {
      throw new BadRequestException('Stage does not belong to this tournament');
    }
    return this.prisma.group.create({
      data: {
        tournamentId,
        stageId: dto.stageId,
        name: dto.name.trim(),
        displayOrder: dto.displayOrder ?? 0,
      },
    });
  }

  async listGroups(tournamentId: string) {
    return this.prisma.group.findMany({
      where: { tournamentId },
      orderBy: { displayOrder: 'asc' },
      include: {
        stage: { select: { id: true, name: true, stageType: true } },
        teams: {
          orderBy: { displayOrder: 'asc' },
          include: {
            team: { select: { id: true, name: true, shortName: true, logoUrl: true } },
          },
        },
      },
    });
  }

  async setGroupTeams(tournamentId: string, groupId: string, dto: SetGroupTeamsDto) {
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, tournamentId },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException('Group not found in this tournament');
    }

    if (dto.teamIds.length > 0) {
      const validTeams = await this.prisma.team.findMany({
        where: { tournamentId, id: { in: dto.teamIds } },
        select: { id: true },
      });
      if (validTeams.length !== dto.teamIds.length) {
        throw new BadRequestException('One or more teams do not belong to this tournament');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.groupTeam.deleteMany({ where: { groupId, tournamentId } });
      if (dto.teamIds.length > 0) {
        await tx.groupTeam.createMany({
          data: dto.teamIds.map((teamId, index) => ({
            tournamentId,
            groupId,
            teamId,
            displayOrder: index,
          })),
        });
      }
      return { groupId, tournamentId, teamIds: dto.teamIds };
    });
  }

  // Manual qualification ONLY (per SoT §4 — never replaced with auto-qualification)
  async setManualQualifications(
    tournamentId: string,
    dto: ManualQualificationDto,
    actor: AuthenticatedUser,
  ) {
    const stage = await this.prisma.tournamentStage.findFirst({
      where: { id: dto.targetStageId, tournamentId },
      select: { id: true, name: true },
    });
    if (!stage) {
      throw new BadRequestException('Target stage does not belong to this tournament');
    }

    if (dto.teamIds.length > 0) {
      const validTeams = await this.prisma.team.findMany({
        where: { tournamentId, id: { in: dto.teamIds } },
        select: { id: true },
      });
      if (validTeams.length !== dto.teamIds.length) {
        throw new BadRequestException('One or more selected teams do not belong to this tournament');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.qualificationSelection.deleteMany({
        where: { tournamentId, targetStageId: dto.targetStageId },
      });

      if (dto.teamIds.length > 0) {
        await tx.qualificationSelection.createMany({
          data: dto.teamIds.map((teamId) => ({
            tournamentId,
            targetStageId: dto.targetStageId,
            teamId,
            selectedByUserId: actor.id,
            notes: dto.notes,
          })),
        });
      }

      await this.auditService.record(
        {
          tournamentId,
          actorUserId: actor.id,
          action: 'MANUAL_QUALIFICATION_UPDATED',
          entityType: 'TournamentStage',
          entityId: dto.targetStageId,
          reason: dto.notes,
          afterJson: { teamIds: dto.teamIds },
        },
        tx,
      );

      return {
        tournamentId,
        targetStageId: dto.targetStageId,
        qualifiedTeamIds: dto.teamIds,
      };
    });
  }
}
