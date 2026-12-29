import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  getLiveness() {
    return {
      status: 'ok' as const,
      service: 'pcl-api',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  async getReadiness() {
    const db = await this.prisma.ping();
    return {
      status: db.ok ? ('ready' as const) : ('not_ready' as const),
      checks: {
        database: db.ok ? 'up' : 'down',
        ...(db.latencyMs !== undefined ? { latencyMs: db.latencyMs } : {}),
        ...(db.error ? { reason: db.error } : {}),
      },
      timestamp: new Date().toISOString(),
    };
  }
}
