import { RaceStatus, type Race, type RaceSyncState, type DirectorShotId } from '@marble-circuit/shared-types';
import { visualThemeForTrack } from '@marble-circuit/track-data';
import type { RaceEntity } from '../race/race.entity';

export function startsInMs(scheduledAt: Date, nowMs = Date.now()): number {
  return Math.max(0, scheduledAt.getTime() - nowMs);
}

export function toRaceDto(entity: RaceEntity, revealSeed = false): Race {
  return {
    id: entity.id,
    status: entity.status,
    format: entity.format,
    trackId: entity.trackId,
    visualTheme: visualThemeForTrack(entity.trackId),
    themeNight: (entity.themeNight as Race['themeNight']) ?? 'standard',
    pointsMultiplier: entity.pointsMultiplier ?? 1,
    preferredCameraShot: (entity.preferredCameraShot as DirectorShotId | null) ?? undefined,
    scheduledAt: entity.scheduledAt.toISOString(),
    bettingClosesAt: entity.bettingClosesAt.toISOString(),
    serverSeedHash: entity.serverSeedHash,
    serverSeed: revealSeed ? entity.serverSeed ?? undefined : undefined,
    clientSeeds: entity.clientSeeds,
    combinedSeed: entity.combinedSeed ?? undefined,
    marbleIds: entity.marbleIds,
    results: entity.results ?? undefined,
    telemetryUrl: entity.telemetryUrl ?? undefined,
    totalPoolRwf: entity.totalPoolRwf,
    rakeRwf: entity.rakeRwf,
    createdAt: entity.createdAt.toISOString(),
    racingStartedAt: entity.racingStartedAt?.toISOString(),
    racingEndsAt: entity.racingEndsAt?.toISOString(),
    telemetryDurationMs: entity.telemetryDurationMs ?? undefined,
    telemetryFrameCount: entity.telemetryFrameCount ?? undefined,
    telemetryTickHz: entity.telemetryTickHz ?? undefined,
  };
}

export function buildSyncState(entity: RaceEntity, now = new Date()): RaceSyncState {
  const frameCount = Math.max(1, entity.telemetryFrameCount ?? 1);
  const revealSeed =
    entity.status === RaceStatus.RACING ||
    entity.status === RaceStatus.COMPLETE ||
    entity.status === RaceStatus.SETTLING;

  let frameIndex = 0;
  let progress = 0;

  if (
    entity.status === RaceStatus.COMPLETE ||
    entity.status === RaceStatus.SETTLING
  ) {
    frameIndex = frameCount - 1;
    progress = 1;
  } else if (entity.racingStartedAt && entity.racingEndsAt) {
    const startMs = entity.racingStartedAt.getTime();
    const endMs = entity.racingEndsAt.getTime();
    const nowMs = now.getTime();
    const durationMs = Math.max(1, endMs - startMs);

    if (nowMs >= endMs) {
      frameIndex = frameCount - 1;
      progress = 1;
    } else if (nowMs <= startMs) {
      frameIndex = 0;
      progress = 0;
    } else {
      progress = (nowMs - startMs) / durationMs;
      frameIndex = Math.min(
        frameCount - 1,
        Math.floor(progress * (frameCount - 1)),
      );
    }
  }

  return {
    raceId: entity.id,
    status: entity.status,
    serverNow: now.toISOString(),
    racingStartedAt: entity.racingStartedAt?.toISOString(),
    racingEndsAt: entity.racingEndsAt?.toISOString(),
    telemetryDurationMs: entity.telemetryDurationMs ?? undefined,
    telemetryFrameCount: entity.telemetryFrameCount ?? undefined,
    telemetryTickHz: entity.telemetryTickHz ?? undefined,
    frameIndex,
    progress,
    race: toRaceDto(entity, revealSeed),
  };
}
