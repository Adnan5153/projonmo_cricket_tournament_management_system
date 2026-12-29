import { NotificationEventType } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { NoopNotificationProvider } from './notification-provider.port';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  it('deduplicates repeated notification events by dedupeKey', async () => {
    const prisma = {
      notificationEvent: {
        findUnique: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
          id: 'ne-1',
          sentAt: null,
        }),
        create: jest.fn().mockResolvedValue({ id: 'ne-1' }),
      },
    };
    const provider = { sendToTopic: jest.fn().mockResolvedValue({ delivered: false, provider: 'unconfigured' }) };
    const service = new NotificationsService(prisma as unknown as PrismaService, provider);

    const first = await service.dispatchDeduplicated({
      matchId: 'm-1',
      eventType: NotificationEventType.WICKET,
      dedupeKey: 'wicket:m-1:d-5',
      topic: 'match:m-1',
      title: 'WICKET!',
      body: 'Bowled out!',
    });
    expect(first.duplicate).toBe(false);
    expect(first.delivered).toBe(false);
    expect(provider.sendToTopic).toHaveBeenCalledTimes(1);

    const second = await service.dispatchDeduplicated({
      matchId: 'm-1',
      eventType: NotificationEventType.WICKET,
      dedupeKey: 'wicket:m-1:d-5',
      topic: 'match:m-1',
      title: 'WICKET!',
      body: 'Bowled out!',
    });
    expect(second.duplicate).toBe(true);
    expect(provider.sendToTopic).toHaveBeenCalledTimes(1); // NOT sent again!
  });

  it('upserts account-free device subscriptions per (deviceToken, topic)', async () => {
    const prisma = {
      deviceSubscription: {
        upsert: jest.fn().mockResolvedValue({
          id: 'sub-1',
          topic: 'match:m-1',
          isActive: true,
        }),
      },
    };
    const service = new NotificationsService(
      prisma as unknown as PrismaService,
      new NoopNotificationProvider(),
    );

    const sub = await service.subscribe({
      deviceToken: 'fcm-token-1234567890-abcdef',
      topic: 'match:11111111-1111-1111-1111-111111111111',
    });
    expect(sub.isActive).toBe(true);
    expect(prisma.deviceSubscription.upsert).toHaveBeenCalledTimes(1);
  });
});
