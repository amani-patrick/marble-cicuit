import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RaceService } from './race.service';

@Injectable()
export class RaceScheduler implements OnModuleInit {
  private readonly logger = new Logger(RaceScheduler.name);

  constructor(private readonly raceService: RaceService) {}

  async onModuleInit() {
    await this.safeTick('startup');
  }

  @Cron(CronExpression.EVERY_10_SECONDS)
  async handleTick() {
    await this.safeTick('cron');
  }

  private async safeTick(source: string) {
    try {
      await this.raceService.tickRaceLoop();
      if (source === 'startup') {
        this.logger.log('Initial race loop tick complete');
      }
    } catch (err) {
      this.logger.error(`Race loop tick failed (${source})`, err instanceof Error ? err.stack : err);
    }
  }
}
