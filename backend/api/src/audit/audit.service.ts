import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface RecordAuditInput {
  tournamentId?: string | null;
  matchId?: string | null;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string | null;
  beforeJson?: Prisma.InputJsonValue;
  afterJson?: Prisma.InputJsonValue;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    input: RecordAuditInput,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditEvent.create({
      data: {
        tournamentId: input.tournamentId ?? null,
        matchId: input.matchId ?? null,
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        reason: input.reason ?? null,
        beforeJson: input.beforeJson,
        afterJson: input.afterJson,
      },
    });
  }

  async list(params: {
    tournamentId?: string;
    matchId?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 25));
    const where: Prisma.AuditEventWhereInput = {
      ...(params.tournamentId ? { tournamentId: params.tournamentId } : {}),
      ...(params.matchId ? { matchId: params.matchId } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.auditEvent.findMany({
        where,
        orderBy: { occurredAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          tournamentId: true,
          matchId: true,
          actorUserId: true,
          action: true,
          entityType: true,
          entityId: true,
          reason: true,
          beforeJson: true,
          afterJson: true,
          occurredAt: true,
          actor: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
            },
          },
        },
      }),
      this.prisma.auditEvent.count({ where }),
    ]);

    return { items, total, page, limit };
  }
}
