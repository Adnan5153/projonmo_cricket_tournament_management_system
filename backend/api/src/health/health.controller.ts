import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../common/auth/auth.decorators';
import { HealthService } from './health.service';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Liveness probe (public, no DB required)' })
  @ApiResponse({ status: 200, description: 'API process is alive.' })
  getLiveness() {
    return this.healthService.getLiveness();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe verifying PostgreSQL connectivity' })
  @ApiResponse({ status: 200, description: 'API and PostgreSQL are ready.' })
  @ApiResponse({ status: 503, description: 'PostgreSQL is unreachable or unconfigured.' })
  async getReadiness(@Res({ passthrough: true }) res: Response) {
    const result = await this.healthService.getReadiness();
    if (result.status !== 'ready') {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return result;
  }
}
