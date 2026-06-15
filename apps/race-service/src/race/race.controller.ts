import { Controller, Get, Param, Query } from '@nestjs/common';
import { RaceService } from './race.service';
import { ShowService } from '../show/show.service';
import { ReplayService } from '../replay/replay.service';
import { TelemetryService } from '../telemetry/telemetry.service';

@Controller('races')
export class RaceController {
  constructor(
    private readonly raceService: RaceService,
    private readonly showService: ShowService,
    private readonly replayService: ReplayService,
    private readonly telemetry: TelemetryService,
  ) {}

  @Get('current')
  getCurrent() {
    return this.raceService.getCurrentRace();
  }

  @Get(':id/sync')
  getSync(@Param('id') id: string) {
    return this.raceService.getRaceSync(id);
  }

  @Get(':id/show')
  getShow(@Param('id') id: string, @Query('brand') brand?: string) {
    return this.showService.getShowState(id, brand);
  }

  @Get(':id/replay')
  getReplay(@Param('id') id: string) {
    return this.replayService.getReplayPackage(id);
  }

  @Get(':id/telemetry')
  async getTelemetry(@Param('id') id: string) {
    const race = await this.raceService.getRaceById(id);
    if (!race.telemetryUrl) {
      return { telemetry: null };
    }
    const telemetry = await this.telemetry.load(race.telemetryUrl);
    return { telemetry };
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.raceService.getRaceById(id);
  }
}
