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
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { CurrentUser, RequirePermission } from '../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import {
  CorrectDeliveryDto,
  CreateCommentaryDto,
  FinalizeMatchDto,
  ManualScoreAdjustmentDto,
  RecordDeliveryDto,
  StartNextInningsDto,
} from './dto/scoring.dto';
import { ScoringService } from './scoring.service';

@ApiTags('Scoring Engine (Authoritative Backend)')
@ApiBearerAuth()
@UseGuards(TournamentPermissionGuard)
@Controller('tournaments/:tournamentId/matches/:matchId')
export class ScoringController {
  constructor(private readonly scoringService: ScoringService) {}

  @Get('scorecard')
  @ApiOperation({ summary: 'Get live authoritative scorecard (works for public & private tournaments)' })
  getScorecard(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
  ) {
    return this.scoringService.getAdminScorecard(tournamentId, matchId);
  }

  @Get('innings/:inningsId/deliveries')
  @ApiOperation({ summary: 'List ordered deliveries for an innings (including voided & corrected)' })
  listDeliveries(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('inningsId', ParseUUIDPipe) inningsId: string,
  ) {
    return this.scoringService.getInningsDeliveries(tournamentId, matchId, inningsId);
  }

  @Post('innings/:inningsId/deliveries')
  @RequirePermission('scoring.record')
  @ApiOperation({ summary: 'Record an idempotent ball-by-ball delivery (transactional)' })
  recordDelivery(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('inningsId', ParseUUIDPipe) inningsId: string,
    @Body() dto: RecordDeliveryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.scoringService.recordDelivery(tournamentId, matchId, inningsId, dto, actor);
  }

  @Patch('innings/:inningsId/deliveries/:deliveryId')
  @RequirePermission('delivery.correct')
  @ApiOperation({ summary: 'Edit/void a previous delivery & deterministically recalculate (audited)' })
  correctDelivery(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('inningsId', ParseUUIDPipe) inningsId: string,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() dto: CorrectDeliveryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.scoringService.correctDelivery(
      tournamentId,
      matchId,
      inningsId,
      deliveryId,
      dto,
      actor,
    );
  }

  @Post('innings/:inningsId/manual-adjustments')
  @RequirePermission('score.manual_adjust')
  @ApiOperation({ summary: 'Add explicit manual score adjustment without fabricating balls (audited)' })
  addManualAdjustment(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Param('inningsId', ParseUUIDPipe) inningsId: string,
    @Body() dto: ManualScoreAdjustmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.scoringService.addManualAdjustment(tournamentId, matchId, inningsId, dto, actor);
  }

  @Post('innings/next')
  @RequirePermission('match.setup')
  @ApiOperation({ summary: 'Start next innings or Super Over innings' })
  startNextInnings(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: StartNextInningsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.scoringService.startNextInnings(tournamentId, matchId, dto, actor);
  }

  @Post('finalize')
  @RequirePermission('match.finalize')
  @ApiOperation({ summary: 'Finalize match result & Player of the Match (audited)' })
  finalizeMatch(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: FinalizeMatchDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.scoringService.finalizeMatch(tournamentId, matchId, dto, actor);
  }

  @Post('commentary')
  @RequirePermission('commentary.manage')
  @ApiOperation({ summary: 'Add/publish EN or BN manual/voice-confirmed commentary' })
  createCommentary(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('matchId', ParseUUIDPipe) matchId: string,
    @Body() dto: CreateCommentaryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.scoringService.createCommentary(tournamentId, matchId, dto, actor);
  }
}
