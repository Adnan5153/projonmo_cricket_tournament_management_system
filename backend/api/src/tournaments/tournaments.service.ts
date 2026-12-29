import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StageType, TournamentStatus, UserRole } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateTournamentDto,
  UpdateTournamentDto,
  UpdateTournamentStatusDto,
  UploadTournamentMediaDto,
} from './dto/tournaments.dto';

@Injectable()
export class TournamentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateTournamentDto, actor: AuthenticatedUser) {
    const existingSlug = await this.prisma.tournament.findUnique({
      where: { slug: dto.slug },
      select: { id: true },
    });
    if (existingSlug) {
      throw new ConflictException('A tournament with that slug already exists');
    }

    return this.prisma.$transaction(async (tx) => {
      const tournament = await tx.tournament.create({
        data: {
          name: dto.name.trim(),
          slug: dto.slug.trim(),
          description: dto.description,
          organizerName: dto.organizerName,
          startDate: dto.startDate ? new Date(dto.startDate) : undefined,
          endDate: dto.endDate ? new Date(dto.endDate) : undefined,
          venuesJson: dto.venues as Prisma.InputJsonValue | undefined,
          format: dto.format,
          defaultOvers: dto.defaultOvers ?? 20,
          defaultInningsCount: dto.defaultInningsCount ?? 2,
          rulesJson: dto.rulesJson as Prisma.InputJsonValue | undefined,
          status: TournamentStatus.UPCOMING,
          isPublic: false,
        },
      });

      if (dto.createDefaultStages !== false) {
        await tx.tournamentStage.createMany({
          data: [
            { tournamentId: tournament.id, name: 'Group Stage', stageType: StageType.GROUP, displayOrder: 1 },
            { tournamentId: tournament.id, name: 'Knockout Stage', stageType: StageType.KNOCKOUT, displayOrder: 2 },
            { tournamentId: tournament.id, name: 'Final', stageType: StageType.FINAL, displayOrder: 3 },
          ],
        });
      }

      await this.auditService.record(
        {
          tournamentId: tournament.id,
          actorUserId: actor.id,
          action: 'TOURNAMENT_CREATED',
          entityType: 'Tournament',
          entityId: tournament.id,
          afterJson: { name: tournament.name, slug: tournament.slug, status: tournament.status },
        },
        tx,
      );

      return tournament;
    });
  }

  async listForActor(actor: AuthenticatedUser) {
    if (actor.role === UserRole.SUPER_ADMIN) {
      return this.prisma.tournament.findMany({
        orderBy: { createdAt: 'desc' },
      });
    }

    // Tournament Admins see ONLY their active assigned tournaments
    return this.prisma.tournament.findMany({
      where: {
        adminAssignments: {
          some: { userId: actor.id, isActive: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        stages: { orderBy: { displayOrder: 'asc' } },
        groups: { orderBy: { displayOrder: 'asc' } },
        _count: { select: { teams: true, matches: true } },
      },
    });
    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }
    return tournament;
  }

  async update(tournamentId: string, dto: UpdateTournamentDto, actor: AuthenticatedUser) {
    await this.ensureExists(tournamentId);
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.tournament.update({
        where: { id: tournamentId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.organizerName !== undefined ? { organizerName: dto.organizerName } : {}),
          ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl } : {}),
          ...(dto.coverImageUrl !== undefined ? { coverImageUrl: dto.coverImageUrl } : {}),
          ...(dto.startDate !== undefined ? { startDate: new Date(dto.startDate) } : {}),
          ...(dto.endDate !== undefined ? { endDate: new Date(dto.endDate) } : {}),
          ...(dto.venues !== undefined ? { venuesJson: dto.venues as Prisma.InputJsonValue } : {}),
          ...(dto.defaultOvers !== undefined ? { defaultOvers: dto.defaultOvers } : {}),
          ...(dto.rulesJson !== undefined ? { rulesJson: dto.rulesJson as Prisma.InputJsonValue } : {}),
        },
      });
      await this.auditService.record(
        {
          tournamentId,
          actorUserId: actor.id,
          action: 'TOURNAMENT_UPDATED',
          entityType: 'Tournament',
          entityId: tournamentId,
          afterJson: dto as unknown as Prisma.InputJsonValue,
        },
        tx,
      );
      return result;
    });
    return updated;
  }

  async updateStatus(
    tournamentId: string,
    dto: UpdateTournamentStatusDto,
    actor: AuthenticatedUser,
  ) {
    const prev = await this.ensureExists(tournamentId);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.tournament.update({
        where: { id: tournamentId },
        data: { status: dto.status, isPublic: dto.isPublic },
      });
      await this.auditService.record(
        {
          tournamentId,
          actorUserId: actor.id,
          action: 'TOURNAMENT_STATUS_UPDATED',
          entityType: 'Tournament',
          entityId: tournamentId,
          beforeJson: { status: prev.status, isPublic: prev.isPublic },
          afterJson: { status: updated.status, isPublic: updated.isPublic },
        },
        tx,
      );
      return updated;
    });
  }

  async uploadMedia(
    tournamentId: string,
    dto: UploadTournamentMediaDto,
    actor: AuthenticatedUser,
  ) {
    await this.ensureExists(tournamentId);
    const cleaned = dto.dataBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '').trim();
    const buffer = Buffer.from(cleaned, 'base64');
    const maxBytes = 5 * 1024 * 1024;
    if (buffer.length === 0 || buffer.length > maxBytes) {
      throw new BadRequestException('Image must be between 1 byte and 5 MB.');
    }

    const isPng =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    const isJpeg =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;

    if ((dto.mimeType === 'image/png' && !isPng) || (dto.mimeType === 'image/jpeg' && !isJpeg)) {
      throw new BadRequestException('Uploaded file bytes do not match a valid PNG or JPEG image.');
    }

    const ext = isPng ? 'png' : 'jpg';
    const fileName = `${tournamentId}-${dto.kind}-${randomBytes(6).toString('hex')}.${ext}`;
    const dir = path.resolve(process.cwd(), 'uploads', 'tournaments');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, fileName), buffer);
    const publicPath = `/uploads/tournaments/${fileName}`;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.tournament.update({
        where: { id: tournamentId },
        data: dto.kind === 'logo' ? { logoUrl: publicPath } : { coverImageUrl: publicPath },
      });
      await this.auditService.record(
        {
          tournamentId,
          actorUserId: actor.id,
          action: 'TOURNAMENT_MEDIA_UPDATED',
          entityType: 'Tournament',
          entityId: tournamentId,
          afterJson: { kind: dto.kind, path: publicPath, sizeBytes: buffer.length },
        },
        tx,
      );
      return updated;
    });
  }

  async listPublic(status?: TournamentStatus, page = 1, limit = 20) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    const where: Prisma.TournamentWhereInput = {
      isPublic: true,
      ...(status ? { status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.tournament.findMany({
        where,
        orderBy: { startDate: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          organizerName: true,
          logoUrl: true,
          coverImageUrl: true,
          startDate: true,
          endDate: true,
          venuesJson: true,
          format: true,
          defaultOvers: true,
          status: true,
          _count: { select: { teams: true, matches: true } },
        },
      }),
      this.prisma.tournament.count({ where }),
    ]);
    return { items, total, page: safePage, limit: safeLimit };
  }

  async getPublicById(tournamentId: string) {
    const tournament = await this.prisma.tournament.findFirst({
      where: { id: tournamentId, isPublic: true },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        organizerName: true,
        logoUrl: true,
        coverImageUrl: true,
        startDate: true,
        endDate: true,
        venuesJson: true,
        format: true,
        defaultOvers: true,
        defaultInningsCount: true,
        rulesJson: true,
        status: true,
        stages: {
          orderBy: { displayOrder: 'asc' },
          select: { id: true, name: true, stageType: true, displayOrder: true },
        },
        groups: {
          orderBy: { displayOrder: 'asc' },
          select: {
            id: true,
            name: true,
            stageId: true,
            teams: {
              select: {
                team: {
                  select: { id: true, name: true, shortName: true, logoUrl: true, accentColor: true },
                },
              },
            },
          },
        },
        announcements: {
          where: { publishedAt: { not: null } },
          orderBy: { publishedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            titleEn: true,
            titleBn: true,
            bodyEn: true,
            bodyBn: true,
            publishedAt: true,
          },
        },
      },
    });
    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }
    return tournament;
  }

  private async ensureExists(tournamentId: string) {
    const t = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { id: true, status: true, isPublic: true },
    });
    if (!t) {
      throw new NotFoundException('Tournament not found');
    }
    return t;
  }
}
