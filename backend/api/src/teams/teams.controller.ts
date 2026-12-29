import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { RequirePermission } from '../common/auth/auth.decorators';
import {
  AddRosterMemberDto,
  CreatePlayerDto,
  CreateTeamDto,
  UpdatePlayerDto,
  UpdateTeamDto,
  UploadPlayerPhotoDto,
} from './dto/teams.dto';
import { TeamsService } from './teams.service';

@ApiTags('Teams, Players & Rosters')
@ApiBearerAuth()
@Controller()
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post('tournaments/:tournamentId/teams')
  @UseGuards(TournamentPermissionGuard)
  @RequirePermission('teams.manage')
  @ApiOperation({ summary: 'Create a team inside a tournament' })
  createTeam(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: CreateTeamDto,
  ) {
    return this.teamsService.createTeam(tournamentId, dto);
  }

  @Patch('tournaments/:tournamentId/teams/:teamId')
  @UseGuards(TournamentPermissionGuard)
  @RequirePermission('teams.manage')
  @ApiOperation({ summary: 'Update a tournament team' })
  updateTeam(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Body() dto: UpdateTeamDto,
  ) {
    return this.teamsService.updateTeam(tournamentId, teamId, dto);
  }

  @Get('tournaments/:tournamentId/teams')
  @UseGuards(TournamentPermissionGuard)
  @ApiOperation({ summary: 'List teams and active rosters in a tournament' })
  listTeams(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.teamsService.listTeams(tournamentId, false);
  }

  @Post('players')
  @ApiOperation({ summary: 'Create a reusable player profile (authenticated admin)' })
  createPlayer(@Body() dto: CreatePlayerDto) {
    return this.teamsService.createPlayer(dto);
  }

  @Patch('players/:playerId')
  @ApiOperation({ summary: 'Update a player profile (authenticated admin)' })
  updatePlayer(
    @Param('playerId', ParseUUIDPipe) playerId: string,
    @Body() dto: UpdatePlayerDto,
  ) {
    return this.teamsService.updatePlayer(playerId, dto);
  }

  @Post('players/:playerId/photo')
  @ApiOperation({ summary: 'Upload player profile picture (PNG/JPEG, max 5 MB)' })
  uploadPlayerPhoto(
    @Param('playerId', ParseUUIDPipe) playerId: string,
    @Body() dto: UploadPlayerPhotoDto,
  ) {
    return this.teamsService.uploadPlayerPhoto(playerId, dto);
  }

  @Delete('players/:playerId/photo')
  @ApiOperation({ summary: 'Remove player profile picture' })
  removePlayerPhoto(@Param('playerId', ParseUUIDPipe) playerId: string) {
    return this.teamsService.removePlayerPhoto(playerId);
  }

  @Post('tournaments/:tournamentId/teams/:teamId/roster')
  @UseGuards(TournamentPermissionGuard)
  @RequirePermission('players.manage')
  @ApiOperation({ summary: 'Add a player to a tournament team roster' })
  addRosterMember(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Body() dto: AddRosterMemberDto,
  ) {
    return this.teamsService.addRosterMember(tournamentId, teamId, dto);
  }

  @Delete('tournaments/:tournamentId/teams/:teamId/roster/:playerId')
  @UseGuards(TournamentPermissionGuard)
  @RequirePermission('players.manage')
  @ApiOperation({ summary: 'Deactivate a player on a roster (preserves match history)' })
  removeRosterMember(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Param('playerId', ParseUUIDPipe) playerId: string,
  ) {
    return this.teamsService.removeRosterMember(tournamentId, teamId, playerId);
  }
}
