import { Controller, Get, Param, Post } from '@nestjs/common';
import { verifyRace } from '@marble-circuit/verify';
import { RaceService } from '../race/race.service';
import { getMarblesForRace } from '../marbles/marble-catalog';

@Controller('races/:raceId/verify')
export class VerifyController {
  constructor(private readonly races: RaceService) {}

  @Get()
  @Post()
  async verify(@Param('raceId') raceId: string) {
    const race = await this.races.getRaceById(raceId);
    if (!race.serverSeed || !race.results) {
      return {
        valid: false,
        message: 'Race not finished or seed not revealed yet',
      };
    }
    return verifyRace({
      serverSeed: race.serverSeed,
      serverSeedHash: race.serverSeedHash,
      clientSeeds: race.clientSeeds,
      trackId: race.trackId,
      marbles: getMarblesForRace(race.marbleIds).map((m) => ({
        id: m.id,
        stats: m.stats,
      })),
      raceId: race.id,
      officialResults: race.results,
    });
  }
}
