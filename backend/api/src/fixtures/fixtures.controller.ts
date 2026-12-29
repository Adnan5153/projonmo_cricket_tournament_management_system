import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MatchStatus } from '@prisma/client';
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { CurrentUser, RequirePermission } from '../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import {
  CreateFixtureDto,
  RecordTossDto,
  SetPlayingXiDto,
  StartMatchDto,
  UpdateFixtureDto,
} from './dto/fixtures.dto';
import { FixturesService } from './fixtures.service';

@ApiTags('Fixtures, Toss & Match Setup')
@ApiBearerAuth()
@UseGuards(TournamentPermissionGuard)
@Controller('tournaments/:tournamentId/matches')
export class FixturesController {
  constructor(private readonly fixturesService: FixturesService) {}

  @Post()
  @RequirePermission('fixtures.manage')
  @ApiOperation({ summary: 'Create a match fixture' })
  create(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: CreateFixtureDto,
  ) {
    return this.fixturesService.createFixture(tournamentId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List matches in an assigned tournament' })
  @ApiQuery({ name: 'status', required: false, enum: MatchStatus })
  @ApiQuery({ name: 'stageId', required: false })
  @ApiQuery({ name: 'groupId', required: false })
  list(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Query('status') status?: MatchStatus,
    @Query('stageId') stageId?: string,
    @Query('groupId') groupId?: string,
  ) {
    return this.fixturesService.listMatches(tournamentId, { status, stageId, groupId }, false);
  }

  @Patch(':matchId')
  @RequirePermission('fixtures.manage')
  @ApiOperation({ summary: 'Edit or reschedule a fixture before completion' })
  update(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: UpdateFixtureDto,
  ) {
    return this.fixturesService.updateFixture(tournamentId, matchId, dto);
  }

  @Put(':matchId/playing-xi')
  @RequirePermission('match.setup')
  @ApiOperation({ summary: 'Set Playing XI for a participating team' })
  setPlayingXi(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: SetPlayingXiDto,
  ) {
    return this.fixturesService.setPlayingXi(tournamentId, matchId, dto);
  }

  @Post(':matchId/toss')
  @RequirePermission('match.setup')
  @ApiOperation({ summary: 'Record toss winner and bat/bowl decision' })
  recordToss(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: RecordTossDto,
  ) {
    return this.fixturesService.recordToss(tournamentId, matchId, dto);
  }

  @Post(':matchId/start')
  @RequirePermission('match.setup')
  @ApiOperation({ summary: 'Validate match setup and start Innings #1 (LIVE)' })
  startMatch(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: StartMatchDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.fixturesService.startMatch(tournamentId, matchId, dto, actor);
  }
}
