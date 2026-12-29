import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AddRosterMemberDto,
  CreatePlayerDto,
  CreateTeamDto,
  UpdatePlayerDto,
  UpdateTeamDto,
  UploadPlayerPhotoDto,
} from './dto/teams.dto';

@Injectable()
export class TeamsService {
  constructor(private readonly prisma: PrismaService) {}

  async createTeam(tournamentId: string, dto: CreateTeamDto) {
    const existing = await this.prisma.team.findUnique({
      where: { tournamentId_name: { tournamentId, name: dto.name.trim() } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Team name already exists in this tournament');
    }
    return this.prisma.team.create({
      data: {
        tournamentId,
        name: dto.name.trim(),
        shortName: dto.shortName.trim().toUpperCase(),
        logoUrl: dto.logoUrl,
        description: dto.description,
        accentColor: dto.accentColor,
      },
    });
  }

  async updateTeam(tournamentId: string, teamId: string, dto: UpdateTeamDto) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, tournamentId },
      select: { id: true },
    });
    if (!team) {
      throw new NotFoundException('Team not found in this tournament');
    }
    return this.prisma.team.update({
      where: { id: teamId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined ? { shortName: dto.shortName.trim().toUpperCase() } : {}),
        ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.accentColor !== undefined ? { accentColor: dto.accentColor } : {}),
      },
    });
  }

  async listTeams(tournamentId: string, publicOnly = false) {
    if (publicOnly) {
      const pub = await this.prisma.tournament.findFirst({
        where: { id: tournamentId, isPublic: true },
        select: { id: true },
      });
      if (!pub) {
        throw new NotFoundException('Tournament not found');
      }
    }

    return this.prisma.team.findMany({
      where: { tournamentId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        tournamentId: true,
        name: true,
        shortName: true,
        logoUrl: true,
        description: true,
        accentColor: true,
        roster: {
          where: { isActive: true },
          select: {
            id: true,
            jerseyNumber: true,
            isCaptain: true,
            isKeeper: true,
            player: {
              select: {
                id: true,
                fullName: true,
                fullNameBn: true,
                photoUrl: true,
                playingRole: true,
                battingStyle: true,
                bowlingStyle: true,
              },
            },
          },
        },
      },
    });
  }

  // Reusable player profile across tournaments (confirmed Phase 2 design)
  async createPlayer(dto: CreatePlayerDto) {
    return this.prisma.player.create({
      data: {
        fullName: dto.fullName.trim(),
        fullNameBn: dto.fullNameBn?.trim(),
        photoUrl: dto.photoUrl,
        battingStyle: dto.battingStyle,
        bowlingStyle: dto.bowlingStyle,
        playingRole: dto.playingRole,
      },
    });
  }

  async updatePlayer(playerId: string, dto: UpdatePlayerDto) {
    const exists = await this.prisma.player.findUnique({ where: { id: playerId }, select: { id: true } });
    if (!exists) {
      throw new NotFoundException('Player not found');
    }
    return this.prisma.player.update({
      where: { id: playerId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.fullNameBn !== undefined ? { fullNameBn: dto.fullNameBn.trim() } : {}),
        ...(dto.photoUrl !== undefined ? { photoUrl: dto.photoUrl } : {}),
        ...(dto.battingStyle !== undefined ? { battingStyle: dto.battingStyle } : {}),
        ...(dto.bowlingStyle !== undefined ? { bowlingStyle: dto.bowlingStyle } : {}),
        ...(dto.playingRole !== undefined ? { playingRole: dto.playingRole } : {}),
      },
    });
  }

  async uploadPlayerPhoto(playerId: string, dto: UploadPlayerPhotoDto) {
    const exists = await this.prisma.player.findUnique({
      where: { id: playerId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException('Player not found');
    }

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
    const fileName = `${playerId}-${randomBytes(6).toString('hex')}.${ext}`;
    const dir = path.resolve(process.cwd(), 'uploads', 'players');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, fileName), buffer);
    const publicPath = `/uploads/players/${fileName}`;

    return this.prisma.player.update({
      where: { id: playerId },
      data: { photoUrl: publicPath },
    });
  }

  async removePlayerPhoto(playerId: string) {
    const exists = await this.prisma.player.findUnique({
      where: { id: playerId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException('Player not found');
    }
    return this.prisma.player.update({
      where: { id: playerId },
      data: { photoUrl: null },
    });
  }

  async getPublicPlayer(playerId: string) {
    const player = await this.prisma.player.findUnique({
      where: { id: playerId },
      select: {
        id: true,
        fullName: true,
        fullNameBn: true,
        photoUrl: true,
        battingStyle: true,
        bowlingStyle: true,
        playingRole: true,
        rosters: {
          where: { team: { tournament: { isPublic: true } } },
          select: {
            jerseyNumber: true,
            isCaptain: true,
            isKeeper: true,
            isActive: true,
            team: {
              select: {
                id: true,
                name: true,
                shortName: true,
                logoUrl: true,
                tournament: { select: { id: true, name: true, status: true } },
              },
            },
          },
        },
      },
    });
    if (!player) {
      throw new NotFoundException('Player not found');
    }
    return player;
  }

  async addRosterMember(tournamentId: string, teamId: string, dto: AddRosterMemberDto) {
    const [team, player] = await Promise.all([
      this.prisma.team.findFirst({ where: { id: teamId, tournamentId }, select: { id: true } }),
      this.prisma.player.findUnique({ where: { id: dto.playerId }, select: { id: true } }),
    ]);
    if (!team) {
      throw new NotFoundException('Team not found in this tournament');
    }
    if (!player) {
      throw new NotFoundException('Player not found');
    }

    const activeDuplicate = await this.prisma.teamPlayer.findFirst({
      where: { teamId, playerId: dto.playerId, isActive: true },
      select: { id: true },
    });
    if (activeDuplicate) {
      throw new ConflictException('Player is already active on this team roster');
    }

    if (dto.jerseyNumber !== undefined) {
      const jerseyTaken = await this.prisma.teamPlayer.findFirst({
        where: { teamId, jerseyNumber: dto.jerseyNumber, isActive: true },
        select: { id: true },
      });
      if (jerseyTaken) {
        throw new ConflictException(`Jersey #${dto.jerseyNumber} is already taken on this team`);
      }
    }

    return this.prisma.teamPlayer.create({
      data: {
        tournamentId,
        teamId,
        playerId: dto.playerId,
        jerseyNumber: dto.jerseyNumber,
        isCaptain: dto.isCaptain ?? false,
        isKeeper: dto.isKeeper ?? false,
        isActive: true,
      },
    });
  }

  // Soft deactivation preserves historical match & tournament statistics (ADR C-04)
  async removeRosterMember(tournamentId: string, teamId: string, playerId: string) {
    const entry = await this.prisma.teamPlayer.findFirst({
      where: { tournamentId, teamId, playerId, isActive: true },
      select: { id: true },
    });
    if (!entry) {
      throw new NotFoundException('Active roster entry not found');
    }
    return this.prisma.teamPlayer.update({
      where: { id: entry.id },
      data: { isActive: false, leftAt: new Date() },
    });
  }
}
