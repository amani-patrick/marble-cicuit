import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { createHash, randomBytes } from 'crypto';
import {
  CurrentRaceResponse,
  Race,
  RaceFormat,
  RaceStatus,
  RaceSyncState,
} from '@marble-circuit/shared-types';
import { RaceEntity } from './race.entity';
import { EventsPublisher } from './events.publisher';
import { SimulationService } from '../simulation/simulation.service';
import { BettingService } from '../betting/betting.service';
import { OddsService } from '../betting/odds.service';
import { ShowService } from '../show/show.service';
import { LeagueService } from '../league/league.service';
import { resolveThemeNight } from '../theme/nights';
import { CameraVoteService } from '../engagement/camera-vote.service';
import { WORLD_TRACK_ROTATION } from '@marble-circuit/track-data';
import { DEFAULT_MARBLE_IDS } from '../marbles/marble-catalog';
import { buildSyncState as computeSyncState, startsInMs as msUntilStart, toRaceDto } from './race-sync.util';

const ACTIVE_STATUSES = [
  RaceStatus.SCHEDULED,
  RaceStatus.BETTING_OPEN,
  RaceStatus.BETTING_CLOSED,
  RaceStatus.SIMULATING,
  RaceStatus.RACING,
  RaceStatus.SETTLING,
];

@Injectable()
export class RaceService {
  private readonly logger = new Logger(RaceService.name);
  private readonly intervalSec = Number(process.env.RACE_INTERVAL_SEC || 120);
  private readonly bettingCloseBeforeMs = Number(
    process.env.BETTING_CLOSE_BEFORE_MS || 5000,
  );
  private readonly playbackMs = Number(process.env.RACE_PLAYBACK_SEC || 35) * 1000;
  private lastSyncPublishMs = 0;

  constructor(
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
    private readonly events: EventsPublisher,
    private readonly simulation: SimulationService,
    private readonly betting: BettingService,
    private readonly odds: OddsService,
    private readonly show: ShowService,
    private readonly league: LeagueService,
    private readonly cameraVote: CameraVoteService,
  ) {}

  toDto(entity: RaceEntity, revealSeed = false): Race {
    return toRaceDto(entity, revealSeed);
  }

  startsInMs(scheduledAt: Date, nowMs = Date.now()): number {
    return msUntilStart(scheduledAt, nowMs);
  }

  buildSyncState(entity: RaceEntity, now = new Date()): RaceSyncState {
    return computeSyncState(entity, now);
  }

  async getCurrentRace(): Promise<CurrentRaceResponse> {
    const now = new Date();
    const entity = await this.races.findOne({
      where: { status: In(ACTIVE_STATUSES) },
      order: { scheduledAt: 'ASC' },
    });
    if (!entity) {
      return { race: null, startsInMs: 0, serverNow: now.toISOString() };
    }
    return {
      race: this.toDto(entity, entity.status === RaceStatus.COMPLETE),
      startsInMs: this.startsInMs(entity.scheduledAt, now.getTime()),
      serverNow: now.toISOString(),
    };
  }

  async getRaceById(id: string): Promise<Race> {
    const entity = await this.races.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException('Race not found');
    }
    const revealSeed =
      entity.status === RaceStatus.RACING ||
      entity.status === RaceStatus.COMPLETE ||
      entity.status === RaceStatus.SETTLING;
    return this.toDto(entity, revealSeed);
  }

  async getRaceSync(id: string): Promise<RaceSyncState> {
    const entity = await this.races.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException('Race not found');
    }
    return computeSyncState(entity);
  }

  async getRaceEntity(id: string): Promise<RaceEntity> {
    const entity = await this.races.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException('Race not found');
    }
    return entity;
  }

  async ensureActiveRace(): Promise<void> {
    const active = await this.races.findOne({
      where: { status: In(ACTIVE_STATUSES) },
    });
    if (!active) {
      await this.createNextRace();
    }
  }

  async createNextRace(): Promise<RaceEntity> {
    const scheduledAt = new Date(Date.now() + this.intervalSec * 1000);
    const bettingClosesAt = new Date(
      scheduledAt.getTime() - this.bettingCloseBeforeMs,
    );
    const serverSeed = randomBytes(32).toString('hex');
    const serverSeedHash = createHash('sha256').update(serverSeed).digest('hex');
    const completedCount = await this.races.count({
      where: { status: RaceStatus.COMPLETE },
    });
    const theme = resolveThemeNight(scheduledAt);
    const trackId =
      theme.trackId ??
      WORLD_TRACK_ROTATION[completedCount % WORLD_TRACK_ROTATION.length];

    const entity = this.races.create({
      id: `mc_${randomBytes(4).toString('hex')}`,
      status: RaceStatus.BETTING_OPEN,
      format: RaceFormat.SPRINT,
      trackId,
      themeNight: theme.id,
      pointsMultiplier: theme.pointsMultiplier,
      preferredCameraShot: null,
      scheduledAt,
      bettingClosesAt,
      serverSeedHash,
      serverSeed,
      clientSeeds: {},
      marbleIds: DEFAULT_MARBLE_IDS,
      totalPoolRwf: 0,
      rakeRwf: 0,
    });

    const saved = await this.races.save(entity);
    await this.events.publishRaceScheduled({
      race: this.toDto(saved),
      startsInMs: this.startsInMs(saved.scheduledAt),
    });
    return saved;
  }

  async tickRaceLoop(): Promise<void> {
    await this.cancelLegacyRaces();

    const active = await this.races.find({
      where: { status: In(ACTIVE_STATUSES) },
      order: { scheduledAt: 'ASC' },
    });

    for (const race of active) {
      try {
        await this.advanceRace(race);
      } catch (err) {
        this.logger.error(`Failed to advance race ${race.id}`, err instanceof Error ? err.stack : err);
        await this.cancelRace(race, 'advance_failed');
      }
    }

    await this.publishLiveSync(active);
    await this.ensureActiveRace();
  }

  /** Phase 0 rows only stored the seed hash — cancel them so a fresh race can start. */
  private async cancelLegacyRaces(): Promise<void> {
    const active = await this.races.find({
      where: { status: In(ACTIVE_STATUSES) },
    });
    for (const race of active) {
      if (!race.serverSeed) {
        await this.cancelRace(race, 'missing_server_seed');
      }
    }
  }

  private async cancelRace(race: RaceEntity, reason: string): Promise<void> {
    if (race.status === RaceStatus.CANCELLED) return;
    this.logger.warn(`Cancelling race ${race.id} (${reason})`);
    await this.betting.refundHeldBets(race.id);
    race.status = RaceStatus.CANCELLED;
    await this.races.save(race);
  }

  private async publishLiveSync(active: RaceEntity[]): Promise<void> {
    const nowMs = Date.now();
    if (nowMs - this.lastSyncPublishMs < 2000) return;

    const live = active.filter((r) =>
      [
        RaceStatus.BETTING_OPEN,
        RaceStatus.BETTING_CLOSED,
        RaceStatus.SIMULATING,
        RaceStatus.RACING,
        RaceStatus.SETTLING,
        RaceStatus.COMPLETE,
      ].includes(r.status),
    );
    if (!live.length) return;

    this.lastSyncPublishMs = nowMs;
    const now = new Date(nowMs);

    for (const race of live) {
      const sync = computeSyncState(race, now);
      if (race.status === RaceStatus.RACING) {
        await this.events.publishRaceSync(sync);
      }
      await this.events.publishShowSync(
        await this.show.buildShowStateFromSync(race, sync, now),
      );
      if (
        race.status === RaceStatus.BETTING_OPEN ||
        race.status === RaceStatus.RACING
      ) {
        const telemetry =
          race.status === RaceStatus.RACING
            ? await this.show.getCachedTelemetry(race.id)
            : null;
        const odds = await this.odds.buildOddsForRace(
          race,
          telemetry,
          sync.frameIndex,
        );
        await this.odds.publishPoolUpdate(race, odds);
      }
    }
  }

  private async advanceRace(initial: RaceEntity): Promise<void> {
    let race = initial;
    const now = Date.now();

    if (!race.serverSeed) {
      await this.cancelRace(race, 'missing_server_seed');
      return;
    }

    if (race.status === RaceStatus.BETTING_OPEN && now >= race.bettingClosesAt.getTime()) {
      race.status = RaceStatus.BETTING_CLOSED;
      await this.races.save(race);
      await this.events.publishRaceBettingClosed({
        raceId: race.id,
        serverSeedHash: race.serverSeedHash,
      });
    }

    if (race.status === RaceStatus.BETTING_CLOSED || race.status === RaceStatus.SIMULATING) {
      if (race.results && race.telemetryUrl) {
        // Simulation already completed; wait for scheduled start.
      } else if (race.status === RaceStatus.BETTING_CLOSED) {
        race.status = RaceStatus.SIMULATING;
        await this.races.save(race);
      }

      if (!race.results) {
        const simulated = await this.simulation.runSimulation(race);
        simulated.status = RaceStatus.SIMULATING;
        race = await this.races.save(simulated);
      }
    }

    if (
      race.status === RaceStatus.SIMULATING &&
      now >= race.scheduledAt.getTime() &&
      race.results
    ) {
      const winningShot = await this.cameraVote.getWinningShot(race.id);
      if (winningShot) {
        race.preferredCameraShot = winningShot;
      }

      const racingStartedAt = new Date(Math.max(now, race.scheduledAt.getTime()));
      race.racingStartedAt = racingStartedAt;
      race.racingEndsAt = new Date(racingStartedAt.getTime() + this.playbackMs);
      race.status = RaceStatus.RACING;
      await this.races.save(race);

      const sync = computeSyncState(race);
      await this.events.publishRaceSimulated({
        raceId: race.id,
        results: race.results,
        serverSeed: race.serverSeed!,
        race: sync.race,
      });
      await this.events.publishRaceRacing(sync);
      await this.events.publishShowSync(await this.show.buildShowStateFromSync(race, sync));
    }

    if (
      race.status === RaceStatus.RACING &&
      race.racingEndsAt &&
      now >= race.racingEndsAt.getTime()
    ) {
      race.status = RaceStatus.SETTLING;
      await this.races.save(race);
      await this.betting.settleRace(race);
      race.status = RaceStatus.COMPLETE;
      await this.races.save(race);
      await this.league.recordRaceResults(
        race.id,
        race.results!,
        race.pointsMultiplier ?? 1,
      );

      const sync = computeSyncState(race);
      await this.events.publishRaceSync(sync);
      await this.events.publishShowSync(await this.show.buildShowStateFromSync(race, sync));
      await this.events.publishRaceComplete({
        raceId: race.id,
        results: race.results!,
        race: sync.race,
        serverSeed: race.serverSeed!,
      });
    }
  }
}
