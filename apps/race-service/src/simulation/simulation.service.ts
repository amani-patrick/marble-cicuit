import { Injectable } from '@nestjs/common';
import { simulate, buildCombinedSeed } from '@marble-circuit/physics-core';
import type { RaceEntity } from '../race/race.entity';
import { getMarblesForRace } from '../marbles/marble-catalog';
import { TelemetryService } from '../telemetry/telemetry.service';

@Injectable()
export class SimulationService {
  constructor(private readonly telemetry: TelemetryService) {}

  async runSimulation(race: RaceEntity): Promise<RaceEntity> {
    if (!race.serverSeed) {
      throw new Error('Missing server seed');
    }
    race.combinedSeed = buildCombinedSeed(race.serverSeed, race.clientSeeds ?? {});
    const marbles = getMarblesForRace(race.marbleIds).map((m) => ({
      id: m.id,
      stats: m.stats,
    }));
    const { results, telemetry } = await simulate({
      seed: race.combinedSeed,
      trackId: race.trackId,
      marbles,
      raceId: race.id,
    });
    const key = await this.telemetry.save(race.id, telemetry);
    const frameCounts = Object.values(telemetry.marbles).map((frames) => frames.length);
    const maxFrames = frameCounts.length ? Math.max(...frameCounts) : 0;
    const lastT = Object.values(telemetry.marbles)
      .flatMap((frames) => frames.map((f) => f.t))
      .reduce((max, t) => Math.max(max, t), 0);

    race.results = results;
    race.telemetryUrl = key;
    race.telemetryFrameCount = maxFrames;
    race.telemetryTickHz = telemetry.tickHz;
    race.telemetryDurationMs = lastT;
    return race;
  }
}
