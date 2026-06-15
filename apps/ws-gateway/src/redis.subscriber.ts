import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';
import {
  REDIS_EVENTS_CHANNEL,
  type RedisEventEnvelope,
} from '@marble-circuit/shared-events';
import { MarbleGateway } from './marble.gateway';

@Injectable()
export class RedisSubscriber implements OnModuleInit, OnModuleDestroy {
  private subscriber!: Redis;

  constructor(private readonly gateway: MarbleGateway) {}

  onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.subscriber = new Redis(url);
    void this.subscriber.subscribe(REDIS_EVENTS_CHANNEL);
    this.subscriber.on('message', (_channel, message) => {
      try {
        const envelope = JSON.parse(message) as RedisEventEnvelope;
        this.gateway.emitEvent(envelope.event, envelope.payload);
      } catch {
        // ignore malformed messages
      }
    });
  }

  async onModuleDestroy() {
    await this.subscriber?.quit();
  }
}
