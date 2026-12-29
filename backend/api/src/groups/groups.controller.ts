import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentPermissionGuard } from '../auth/guards/tournament-permission.guard';
import { CurrentUser, RequirePermission } from '../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import {
  CreateGroupDto,
  CreateStageDto,
  ManualQualificationDto,
  SetGroupTeamsDto,
} from './dto/groups.dto';
import { GroupsService } from './groups.service';

@ApiTags('Stages, Groups & Qualification')
@ApiBearerAuth()
@UseGuards(TournamentPermissionGuard)
@Controller('tournaments/:tournamentId')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post('stages')
  @RequirePermission('groups.manage')
  @ApiOperation({ summary: 'Create a tournament stage' })
  createStage(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: CreateStageDto,
  ) {
    return this.groupsService.createStage(tournamentId, dto);
  }

  @Post('groups')
  @RequirePermission('groups.manage')
  @ApiOperation({ summary: 'Create a group inside a tournament stage' })
  createGroup(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: CreateGroupDto,
  ) {
    return this.groupsService.createGroup(tournamentId, dto);
  }

  @Get('groups')
  @ApiOperation({ summary: 'List groups and assigned teams' })
  listGroups(@Param('tournamentId', ParseUUIDPipe) tournamentId: string) {
    return this.groupsService.listGroups(tournamentId);
  }

  @Put('groups/:groupId/teams')
  @RequirePermission('groups.manage')
  @ApiOperation({ summary: 'Manually assign teams to a group' })
  setGroupTeams(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: SetGroupTeamsDto,
  ) {
    return this.groupsService.setGroupTeams(tournamentId, groupId, dto);
  }

  @Put('qualifications')
  @RequirePermission('qualifications.manage')
  @ApiOperation({ summary: 'Manually select teams qualifying to a stage (audited)' })
  setQualifications(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Body() dto: ManualQualificationDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.groupsService.setManualQualifications(tournamentId, dto, actor);
  }
}
