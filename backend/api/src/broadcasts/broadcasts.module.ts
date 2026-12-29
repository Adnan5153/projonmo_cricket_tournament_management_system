import { Module } from '@nestjs/common';
import {
  BROADCAST_PROVIDER,
  UnconfiguredBroadcastProvider,
} from './broadcast-provider.port';
import { BroadcastsController } from './broadcasts.controller';
import { BroadcastsService } from './broadcasts.service';

@Module({
  controllers: [BroadcastsController],
  providers: [
    BroadcastsService,
    { provide: BROADCAST_PROVIDER, useClass: UnconfiguredBroadcastProvider },
  ],
  exports: [BroadcastsService],
})
export class BroadcastsModule {}
