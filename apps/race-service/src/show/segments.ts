import { RaceStatus, type ShowSegment } from '@marble-circuit/shared-types';
import type { RaceEntity } from '../race/race.entity';

const GRID_LEAD_MS = 30_000;
const COUNTDOWN_MS = 3_000;
const PODIUM_MS = 25_000;

export interface ResolvedSegment {
  segment: ShowSegment;
  startedAt: Date;
  endsAt: Date;
}

export function resolveSegment(entity: RaceEntity, now = new Date()): ResolvedSegment {
  const nowMs = now.getTime();
  const scheduledMs = entity.scheduledAt.getTime();
  const bettingCloseMs = entity.bettingClosesAt.getTime();
  const gridStartMs = scheduledMs - GRID_LEAD_MS;
  const countdownStartMs = scheduledMs - COUNTDOWN_MS;
  const racingStartMs = entity.racingStartedAt?.getTime() ?? scheduledMs;
  const racingEndMs =
    entity.racingEndsAt?.getTime() ?? racingStartMs + 35_000;
  const podiumEndMs = racingEndMs + PODIUM_MS;

  if (
    entity.status === RaceStatus.COMPLETE ||
    entity.status === RaceStatus.SETTLING
  ) {
    return {
      segment: 'PODIUM',
      startedAt: new Date(racingEndMs),
      endsAt: new Date(podiumEndMs),
    };
  }

  if (entity.status === RaceStatus.RACING) {
    return {
      segment: 'RACING',
      startedAt: new Date(racingStartMs),
      endsAt: new Date(racingEndMs),
    };
  }

  if (
    entity.status === RaceStatus.BETTING_CLOSED ||
    entity.status === RaceStatus.SIMULATING
  ) {
    if (nowMs >= countdownStartMs) {
      return {
        segment: 'COUNTDOWN',
        startedAt: new Date(countdownStartMs),
        endsAt: new Date(scheduledMs),
      };
    }
    return {
      segment: 'LOCKED',
      startedAt: new Date(bettingCloseMs),
      endsAt: new Date(countdownStartMs),
    };
  }

  if (entity.status === RaceStatus.BETTING_OPEN) {
    if (nowMs >= gridStartMs) {
      return {
        segment: 'GRID',
        startedAt: new Date(gridStartMs),
        endsAt: new Date(bettingCloseMs),
      };
    }
    return {
      segment: 'DESK',
      startedAt: entity.createdAt,
      endsAt: new Date(gridStartMs),
    };
  }

  return {
    segment: 'VENUE',
    startedAt: now,
    endsAt: new Date(nowMs + 60_000),
  };
}

export function segmentProgress(resolved: ResolvedSegment, nowMs: number): number {
  const start = resolved.startedAt.getTime();
  const end = resolved.endsAt.getTime();
  const duration = Math.max(1, end - start);
  return Math.max(0, Math.min(1, (nowMs - start) / duration));
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}
