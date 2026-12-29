import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MatchStatus, TournamentStatus } from '@prisma/client';
import { BroadcastsService } from '../broadcasts/broadcasts.service';
import { Public } from '../common/auth/auth.decorators';
import { FixturesService } from '../fixtures/fixtures.service';
import { SubscribeDeviceDto, UnsubscribeDeviceDto } from '../notifications/dto/notifications.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { ScoringService } from '../scoring/scoring.service';
import { TeamsService } from '../teams/teams.service';
import { TournamentsService } from '../tournaments/tournaments.service';

@ApiTags('Public Spectator (No Auth, Read-Only)')
@Public()
@Controller('public')
export class PublicController {
  constructor(
    private readonly tournamentsService: TournamentsService,
    private readonly teamsService: TeamsService,
    private readonly fixturesService: FixturesService,
    private readonly scoringService: ScoringService,
    private readonly broadcastsService: BroadcastsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get('tournaments')
  @ApiOperation({ summary: 'Browse published public tournaments (no login required)' })
  @ApiQuery({ name: 'status', required: false, enum: TournamentStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  listTournaments(
    @Query('status') status?: TournamentStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.tournamentsService.listPublic(status, page, limit);
  }

  @Get('tournaments/:tournamentId')
  @ApiOperation({ summary: 'Get public tournament details, stages, groups, and announcements' })
  getTournament(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.tournamentsService.getPublicById(tournamentId);
  }

  @Get('tournaments/:tournamentId/teams')
  @ApiOperation({ summary: 'Get teams and active rosters for a public tournament' })
  listTeams(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.teamsService.listTeams(tournamentId, true);
  }

  @Get('tournaments/:tournamentId/matches')
  @ApiOperation({ summary: 'Browse fixtures & live/completed matches for a public tournament' })
  @ApiQuery({ name: 'status', required: false, enum: MatchStatus })
  @ApiQuery({ name: 'stageId', required: false })
  @ApiQuery({ name: 'groupId', required: false })
  listMatches(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Query('status') status?: MatchStatus,
    @Query('stageId') stageId?: string,
    @Query('groupId') groupId?: string,
  ) {
    return this.fixturesService.listMatches(tournamentId, { status, stageId, groupId }, true);
  }

  @Get('matches/:matchId')
  @ApiOperation({ summary: 'Get public match details, toss, Playing XI, innings, and result' })
  getMatch(@Param('matchId', ParseUUIDPipe) matchId: string) {
    return this.fixturesService.getPublicMatch(matchId);
  }

  @Get('players/:playerId')
  @ApiOperation({ summary: 'Get public player profile and rosters across public tournaments' })
  getPlayer(@Param('playerId', ParseUUIDPipe) playerId: string) {
    return this.teamsService.getPublicPlayer(playerId);
  }

  @Get('matches/:matchId/scorecard')
  @ApiOperation({ summary: 'Get full authoritative batting, bowling, extras, FOW & result scorecard' })
  getScorecard(@Param('matchId', ParseUUIDPipe) matchId: string) {
    return this.scoringService.getPublicScorecard(matchId);
  }

  @Get('matches/:matchId/commentary')
  @ApiOperation({ summary: 'Get published EN/BN ball-by-ball commentary for a public match' })
  getCommentary(@Param('matchId', ParseUUIDPipe) matchId: string) {
    return this.scoringService.getPublicCommentary(matchId);
  }

  @Get('tournaments/:tournamentId/standings')
  @ApiOperation({ summary: 'Get derived team standings (M, W, L, T, NR, Pts, NRR) & leaders' })
  getStandings(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.scoringService.getPublicStandings(tournamentId);
  }

  @Get('matches/:matchId/broadcasts')
  @ApiOperation({ summary: 'Get broadcast and replay metadata for a public match' })
  getBroadcasts(@Param('matchId', ParseUUIDPipe) matchId: string) {
    return this.broadcastsService.getPublicBroadcasts(matchId);
  }

  @Post('notifications/subscribe')
  @ApiOperation({ summary: 'Account-free spectator device topic subscription' })
  subscribeDevice(@Body() dto: SubscribeDeviceDto) {
    return this.notificationsService.subscribe(dto);
  }

  @Post('notifications/unsubscribe')
  @ApiOperation({ summary: 'Unsubscribe device token from a match/tournament topic' })
  unsubscribeDevice(@Body() dto: UnsubscribeDeviceDto) {
    return this.notificationsService.unsubscribe(dto);
  }
}
