import { Controller, Get, Param } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RaceEntity } from '../race/race.entity';
import { OddsService } from './odds.service';

@Controller('races/:raceId/odds')
export class OddsController {
  constructor(
    private readonly odds: OddsService,
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
  ) {}

  @Get()
  async getOdds(@Param('raceId') raceId: string) {
    const race = await this.races.findOne({ where: { id: raceId } });
    if (!race) {
      return { odds: null };
    }
    const odds = await this.odds.buildPoolOdds(race);
    return { odds };
  }
}
