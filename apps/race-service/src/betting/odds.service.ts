import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BetStatus,
  BetType,
  RaceStatus,
  type RaceOddsState,
  type TelemetryBlob,
} from '@marble-circuit/shared-types';
import { BetEntity } from './bet.entity';
import { RaceEntity } from '../race/race.entity';
import { computeIndicativeRaceOdds, computePoolOdds } from './odds.util';
import { EventsPublisher } from '../race/events.publisher';

@Injectable()
export class OddsService {
  private readonly rakeRate = Number(process.env.RACE_RAKE_PERCENT || 5) / 100;

  constructor(
    @InjectRepository(BetEntity)
    private readonly bets: Repository<BetEntity>,
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
    private readonly events: EventsPublisher,
  ) {}

  async buildPoolOdds(race: RaceEntity): Promise<RaceOddsState> {
    const held = await this.bets.find({
      where: { raceId: race.id, status: BetStatus.HELD },
    });
    return computePoolOdds(
      race.id,
      race.marbleIds,
      held.map((b) => ({
        type: b.type,
        marbleId: b.selection[0],
        amountRwf: b.amountRwf,
      })),
      this.rakeRate,
    );
  }

  async buildOddsForRace(
    race: RaceEntity,
    telemetry?: TelemetryBlob | null,
    frameIndex?: number,
  ): Promise<RaceOddsState> {
    const held = await this.bets.find({
      where: { raceId: race.id, status: BetStatus.HELD },
    });
    const pool = computePoolOdds(
      race.id,
      race.marbleIds,
      held.map((b) => ({
        type: b.type,
        marbleId: b.selection[0],
        amountRwf: b.amountRwf,
      })),
      this.rakeRate,
    );
    if (
      race.status === RaceStatus.RACING &&
      telemetry &&
      typeof frameIndex === 'number'
    ) {
      const winStakes = new Map<string, number>();
      for (const id of race.marbleIds) winStakes.set(id, 0);
      for (const bet of held) {
        if (bet.type === BetType.WIN) {
          winStakes.set(
            bet.selection[0],
            (winStakes.get(bet.selection[0]) ?? 0) + bet.amountRwf,
          );
        }
      }
      return computeIndicativeRaceOdds(
        pool,
        telemetry,
        race.marbleIds,
        frameIndex,
        winStakes,
      );
    }
    return pool;
  }

  async publishPoolUpdate(race: RaceEntity, odds: RaceOddsState): Promise<void> {
    await this.events.publishRacePoolUpdate({ raceId: race.id, odds });
  }

  async refreshAndPublish(race: RaceEntity): Promise<RaceOddsState> {
    const odds = await this.buildPoolOdds(race);
    await this.publishPoolUpdate(race, odds);
    return odds;
  }
}
