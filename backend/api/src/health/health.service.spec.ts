import { PrismaService } from '../prisma/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok liveness payload', () => {
    const prisma = { ping: jest.fn() } as unknown as PrismaService;
    const service = new HealthService(prisma);

    const res = service.getLiveness();
    expect(res.status).toBe('ok');
    expect(res.service).toBe('pcl-api');
    expect(typeof res.uptimeSeconds).toBe('number');
  });

  it('reports ready when database ping succeeds', async () => {
    const prisma = {
      ping: jest.fn().mockResolvedValue({ ok: true, latencyMs: 12 }),
    } as unknown as PrismaService;
    const service = new HealthService(prisma);

    const res = await service.getReadiness();
    expect(res.status).toBe('ready');
    expect(res.checks.database).toBe('up');
    expect(res.checks.latencyMs).toBe(12);
  });

  it('reports not_ready when database ping fails', async () => {
    const prisma = {
      ping: jest.fn().mockResolvedValue({ ok: false, error: 'Database unreachable' }),
    } as unknown as PrismaService;
    const service = new HealthService(prisma);

    const res = await service.getReadiness();
    expect(res.status).toBe('not_ready');
    expect(res.checks.database).toBe('down');
    expect(res.checks.reason).toBe('Database unreachable');
  });
});
