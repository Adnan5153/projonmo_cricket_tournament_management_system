import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? ['warn', 'error']
          : ['error'],
    });
  }

  async ping(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
    if (!process.env.DATABASE_URL) {
      return { ok: false, error: 'DATABASE_URL not configured' };
    }
    const start = Date.now();
    try {
      await this.$queryRaw`SELECT 1`;
      return { ok: true, latencyMs: Date.now() - start };
    } catch (err) {
      this.logger.warn(
        `Database ping failed: ${err instanceof Error ? err.name : 'UnknownError'}`,
      );
      return { ok: false, error: 'Database unreachable' };
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
