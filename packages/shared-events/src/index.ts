import type { RaceScheduledPayload } from '@marble-circuit/shared-types';

export const REDIS_EVENTS_CHANNEL = 'marble:events';

export const WS_NAMESPACE = 'marble-events';

export const ServerEvents = {
  RACE_SCHEDULED: 'race.scheduled',
  RACE_BETTING_OPEN: 'race.betting_open',
  RACE_POOL_UPDATE: 'race.pool_update',
  RACE_BETTING_CLOSED: 'race.betting_closed',
  RACE_SIMULATED: 'race.simulated',
  RACE_RACING: 'race.racing',
  RACE_SYNC: 'race.sync',
  SHOW_SYNC: 'show.sync',
  RACE_FRAME: 'race.frame',
  RACE_COMPLETE: 'race.complete',
  CHAT_MESSAGE: 'chat.message',
} as const;

export const ClientEvents = {
  CHAT_SEND: 'chat.send',
  RACE_SUBSCRIBE: 'race.subscribe',
} as const;

export type ServerEventName = (typeof ServerEvents)[keyof typeof ServerEvents];

export interface RedisEventEnvelope<T = unknown> {
  event: ServerEventName;
  payload: T;
}

export type RaceScheduledEvent = RedisEventEnvelope<RaceScheduledPayload>;
