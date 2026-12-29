import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { CurrentUser, RequirePermission, Roles } from '../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import {
  CreateTournamentDto,
  UpdateTournamentDto,
  UpdateTournamentStatusDto,
  UploadTournamentMediaDto,
} from './dto/tournaments.dto';
import { TournamentsService } from './tournaments.service';

@ApiTags('Tournaments (Admin)')
@ApiBearerAuth()
@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Post()
  @Roles(UserRole.SUPER_ADMIN) // Enforced per ADR C-03: Super Admin only
  @ApiOperation({ summary: 'Create a tournament (Super Admin only)' })
  create(@Body() dto: CreateTournamentDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.tournamentsService.create(dto, actor);
  }

  @Get()
  @ApiOperation({ summary: 'List tournaments visible to the authenticated admin' })
  list(@CurrentUser() actor: AuthenticatedUser) {
    return this.tournamentsService.listForActor(actor);
  }

  @Get(':tournamentId')
  @UseGuards(TournamentPermissionGuard)
  @ApiOperation({ summary: 'Get tournament details (assigned admin or Super Admin)' })
  getById(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.tournamentsService.getById(tournamentId);
  }

  @Patch(':tournamentId')
  @UseGuards(TournamentPermissionGuard)
  @RequirePermission('tournament.edit')
  @ApiOperation({ summary: 'Edit tournament metadata/rules' })
  update(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: UpdateTournamentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tournamentsService.update(tournamentId, dto, actor);
  }

  @Patch(':tournamentId/status')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update tournament status & public visibility (Super Admin only)' })
  updateStatus(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: UpdateTournamentStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tournamentsService.updateStatus(tournamentId, dto, actor);
  }

  @Post(':tournamentId/media')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Upload tournament logo or cover image (PNG/JPEG, max 5 MB)' })
  uploadMedia(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: UploadTournamentMediaDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tournamentsService.uploadMedia(tournamentId, dto, actor);
  }
}
