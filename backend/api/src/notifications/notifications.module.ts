import { Module } from '@nestjs/common';
import {
  NoopNotificationProvider,
  NOTIFICATION_PROVIDER,
} from './notification-provider.port';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    { provide: NOTIFICATION_PROVIDER, useClass: NoopNotificationProvider },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
