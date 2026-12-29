import { Global, Module } from '@nestjs/common';
import { MatchGateway } from './match.gateway';
import { RealtimeService } from './realtime.service';

@Global()
@Module({
  providers: [RealtimeService, MatchGateway],
  exports: [RealtimeService],
})
export class RealtimeModule {}
