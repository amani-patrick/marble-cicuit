import type { RaceSyncState } from '@marble-circuit/shared-types';
import { RaceStatus } from '@marble-circuit/shared-types';

export function computeServerOffsetMs(serverNowIso: string): number {
  return Date.parse(serverNowIso) - Date.now();
}

export function computePlayback(
  sync: Pick<
    RaceSyncState,
    | 'status'
    | 'racingStartedAt'
    | 'racingEndsAt'
    | 'telemetryFrameCount'
    | 'frameIndex'
    | 'progress'
  >,
  serverOffsetMs: number,
  nowMs = Date.now(),
): { frameIndex: number; progress: number; finished: boolean } {
  const frameCount = Math.max(1, sync.telemetryFrameCount ?? 1);

  if (
    sync.status === RaceStatus.COMPLETE ||
    sync.status === RaceStatus.SETTLING
  ) {
    return { frameIndex: frameCount - 1, progress: 1, finished: true };
  }

  if (!sync.racingStartedAt || !sync.racingEndsAt) {
    return { frameIndex: 0, progress: 0, finished: false };
  }

  const serverNow = nowMs + serverOffsetMs;
  const startMs = Date.parse(sync.racingStartedAt);
  const endMs = Date.parse(sync.racingEndsAt);
  const durationMs = Math.max(1, endMs - startMs);

  if (serverNow >= endMs) {
    return { frameIndex: frameCount - 1, progress: 1, finished: true };
  }

  if (serverNow <= startMs) {
    return { frameIndex: 0, progress: 0, finished: false };
  }

  const progress = (serverNow - startMs) / durationMs;
  const frameIndex = Math.min(
    frameCount - 1,
    Math.floor(progress * (frameCount - 1)),
  );

  return { frameIndex, progress, finished: false };
}

export function mergeSyncState(
  prev: RaceSyncState | null,
  next: RaceSyncState,
): RaceSyncState {
  if (!prev || prev.raceId !== next.raceId) return next;
  return {
    ...next,
    race: next.race ?? prev.race,
  };
}
