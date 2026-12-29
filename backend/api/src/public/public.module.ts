import { Module } from '@nestjs/common';
import { BroadcastsModule } from '../broadcasts/broadcasts.module';
import { FixturesModule } from '../fixtures/fixtures.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ScoringModule } from '../scoring/scoring.module';
import { TeamsModule } from '../teams/teams.module';
import { TournamentsModule } from '../tournaments/tournaments.module';
import { PublicController } from './public.controller';

@Module({
  imports: [
    TournamentsModule,
    TeamsModule,
    FixturesModule,
    ScoringModule,
    BroadcastsModule,
    NotificationsModule,
  ],
  controllers: [PublicController],
})
export class PublicModule {}
