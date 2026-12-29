import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { LanguageCode, NotificationEventType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  NOTIFICATION_PROVIDER,
  type NotificationProviderPort,
} from './notification-provider.port';
import type {
  DispatchAnnouncementDto,
  SubscribeDeviceDto,
  UnsubscribeDeviceDto,
} from './dto/notifications.dto';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(NOTIFICATION_PROVIDER) private readonly provider: NotificationProviderPort,
  ) {}

  // Account-free device topic subscription (supports multiple topics per device token)
  async subscribe(dto: SubscribeDeviceDto) {
    return this.prisma.deviceSubscription.upsert({
      where: {
        deviceToken_topic: {
          deviceToken: dto.deviceToken.trim(),
          topic: dto.topic,
        },
      },
      update: {
        isActive: true,
        language: dto.language ?? LanguageCode.EN,
        platform: dto.platform ?? 'android',
      },
      create: {
        deviceToken: dto.deviceToken.trim(),
        topic: dto.topic,
        language: dto.language ?? LanguageCode.EN,
        platform: dto.platform ?? 'android',
        isActive: true,
      },
      select: {
        id: true,
        topic: true,
        language: true,
        platform: true,
        isActive: true,
        updatedAt: true,
      },
    });
  }

  async unsubscribe(dto: UnsubscribeDeviceDto) {
    const existing = await this.prisma.deviceSubscription.findUnique({
      where: {
        deviceToken_topic: {
          deviceToken: dto.deviceToken.trim(),
          topic: dto.topic,
        },
      },
      select: { id: true },
    });
    if (!existing) {
      return { ok: true, unsubscribed: false };
    }
    await this.prisma.deviceSubscription.update({
      where: { id: existing.id },
      data: { isActive: false },
    });
    return { ok: true, unsubscribed: true };
  }

  /**
   * Deduplicated notification dispatch keyed by `dedupeKey` (prevents duplicate alerts).
   */
  async dispatchDeduplicated(params: {
    tournamentId?: string;
    matchId?: string;
    eventType: NotificationEventType;
    dedupeKey: string;
    topic: string;
    title: string;
    body: string;
  }) {
    const existing = await this.prisma.notificationEvent.findUnique({
      where: { dedupeKey: params.dedupeKey },
      select: { id: true, sentAt: true },
    });
    if (existing) {
      return { duplicate: true, eventId: existing.id, delivered: existing.sentAt !== null };
    }

    const sendResult = await this.provider.sendToTopic({
      topic: params.topic,
      title: params.title,
      body: params.body,
      data: {
        eventType: params.eventType,
        ...(params.tournamentId ? { tournamentId: params.tournamentId } : {}),
        ...(params.matchId ? { matchId: params.matchId } : {}),
      },
    });

    const record = await this.prisma.notificationEvent.create({
      data: {
        tournamentId: params.tournamentId ?? null,
        matchId: params.matchId ?? null,
        eventType: params.eventType,
        dedupeKey: params.dedupeKey,
        payloadJson: {
          topic: params.topic,
          title: params.title,
          body: params.body,
          provider: sendResult.provider,
        } as Prisma.InputJsonValue,
        sentAt: sendResult.delivered ? new Date() : null,
      },
    });

    return {
      duplicate: false,
      eventId: record.id,
      delivered: sendResult.delivered,
      provider: sendResult.provider,
    };
  }

  async announceTournament(tournamentId: string, dto: DispatchAnnouncementDto) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { id: true },
    });
    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }

    return this.dispatchDeduplicated({
      tournamentId,
      eventType: NotificationEventType.TOURNAMENT_ANNOUNCEMENT,
      dedupeKey: `announcement:${tournamentId}:${dto.dedupeKey}`,
      topic: `tournament:${tournamentId}`,
      title: dto.title.trim(),
      body: dto.body.trim(),
    });
  }
}
