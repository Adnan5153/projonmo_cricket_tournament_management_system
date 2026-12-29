import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, Roles } from '../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../common/auth/auth.types';
import { AdminsService } from './admins.service';
import {
  AssignTournamentPermissionsDto,
  CreateAdminDto,
  UpdateAdminStatusDto,
} from './dto/admins.dto';

@ApiTags('Admins & Permissions')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN)
@Controller()
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Post('admins')
  @ApiOperation({ summary: 'Create a Tournament Admin account (Super Admin only)' })
  create(@Body() dto: CreateAdminDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.adminsService.createTournamentAdmin(dto, actor);
  }

  @Get('admins')
  @ApiOperation({ summary: 'List all administrators and assignments (Super Admin only)' })
  list() {
    return this.adminsService.listAdmins();
  }

  @Patch('admins/:userId/status')
  @ApiOperation({ summary: 'Update admin account status and revoke sessions if inactive' })
  updateStatus(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateAdminStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.adminsService.updateStatus(userId, dto, actor);
  }

  @Get('permissions')
  @ApiOperation({ summary: 'List all granular permission definitions' })
  listPermissions() {
    return this.adminsService.listPermissions();
  }

  @Put('tournaments/:tournamentId/admins/:userId')
  @ApiOperation({ summary: 'Assign Tournament Admin and replace granular permissions (audited)' })
  assignPermissions(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AssignTournamentPermissionsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.adminsService.assignTournamentPermissions(tournamentId, userId, dto, actor);
  }
}
