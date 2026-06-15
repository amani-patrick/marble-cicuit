import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import {
  REDIS_EVENTS_CHANNEL,
  ServerEvents,
  type RedisEventEnvelope,
} from '@marble-circuit/shared-events';
import type {
  ChatMessage,
  RaceCompletePayload,
  RacePoolUpdatePayload,
  RaceRacingPayload,
  RaceScheduledPayload,
  RaceSimulatedPayload,
  RaceSyncState,
  ShowSyncState,
} from '@marble-circuit/shared-types';

@Injectable()
export class EventsPublisher implements OnModuleDestroy {
  private readonly redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  private async publish<T>(event: string, payload: T): Promise<void> {
    const envelope: RedisEventEnvelope<T> = { event: event as RedisEventEnvelope['event'], payload };
    await this.redis.publish(REDIS_EVENTS_CHANNEL, JSON.stringify(envelope));
  }

  publishRaceScheduled(payload: RaceScheduledPayload) {
    return this.publish(ServerEvents.RACE_SCHEDULED, payload);
  }

  publishRaceBettingClosed(payload: { raceId: string; serverSeedHash: string }) {
    return this.publish(ServerEvents.RACE_BETTING_CLOSED, payload);
  }

  publishRacePoolUpdate(payload: RacePoolUpdatePayload) {
    return this.publish(ServerEvents.RACE_POOL_UPDATE, payload);
  }

  publishRaceSimulated(payload: RaceSimulatedPayload) {
    return this.publish(ServerEvents.RACE_SIMULATED, payload);
  }

  publishRaceRacing(payload: RaceRacingPayload) {
    return this.publish(ServerEvents.RACE_RACING, payload);
  }

  publishRaceSync(payload: RaceSyncState) {
    return this.publish(ServerEvents.RACE_SYNC, payload);
  }

  publishShowSync(payload: ShowSyncState) {
    return this.publish(ServerEvents.SHOW_SYNC, payload);
  }

  publishRaceComplete(payload: RaceCompletePayload) {
    return this.publish(ServerEvents.RACE_COMPLETE, payload);
  }

  publishChatMessage(payload: ChatMessage) {
    return this.publish(ServerEvents.CHAT_MESSAGE, payload);
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
