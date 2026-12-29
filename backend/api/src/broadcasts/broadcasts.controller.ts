import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { CurrentUser, RequirePermission } from '../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { BroadcastsService } from './broadcasts.service';
import { AttachReplayDto, EndBroadcastDto, StartBroadcastDto } from './dto/broadcasts.dto';

@ApiTags('Broadcasts & Replays')
@ApiBearerAuth()
@UseGuards(TournamentPermissionGuard)
@Controller('tournaments/:tournamentId/matches/:matchId/broadcasts')
export class BroadcastsController {
  constructor(private readonly broadcastsService: BroadcastsService) {}

  @Post('start')
  @RequirePermission('broadcast.manage')
  @ApiOperation({ summary: 'Start a live match broadcast session (provider-independent)' })
  start(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: StartBroadcastDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.broadcastsService.startBroadcast(tournamentId, matchId, dto, actor);
  }

  @Post(':broadcastId/end')
  @RequirePermission('broadcast.manage')
  @ApiOperation({ summary: 'End a broadcast and optionally register a replay asset' })
  end(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('broadcastId', ParseUUIDPipe) broadcastId: string,
    @Body() dto: EndBroadcastDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.broadcastsService.endBroadcast(tournamentId, matchId, broadcastId, dto, actor);
  }

  @Post(':broadcastId/replays')
  @RequirePermission('broadcast.manage')
  @ApiOperation({ summary: 'Attach or register replay metadata for a broadcast' })
  attachReplay(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('broadcastId', ParseUUIDPipe) broadcastId: string,
    @Body() dto: AttachReplayDto,
  ) {
    return this.broadcastsService.attachReplay(tournamentId, matchId, broadcastId, dto);
  }
}
