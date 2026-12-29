import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { RequirePermission } from '../common/auth/auth.decorators';
import { DispatchAnnouncementDto } from './dto/notifications.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications (Admin)')
@ApiBearerAuth()
@UseGuards(TournamentPermissionGuard)
@Controller('tournaments/:tournamentId/notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('announcement')
  @RequirePermission('announcements.manage')
  @ApiOperation({ summary: 'Dispatch deduplicated tournament announcement notification' })
  announce(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: DispatchAnnouncementDto,
  ) {
    return this.notificationsService.announceTournament(tournamentId, dto);
  }
}
