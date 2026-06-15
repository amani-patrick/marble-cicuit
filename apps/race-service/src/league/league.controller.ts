import { Controller, Get, Param } from '@nestjs/common';
import { LeagueService } from './league.service';

@Controller()
export class LeagueController {
  constructor(private readonly league: LeagueService) {}

  @Get('league/standings')
  getStandings() {
    return this.league.getStandings().then((standings) => ({
      standings,
      updatedAt: new Date().toISOString(),
    }));
  }

  @Get('marbles/:idOrSlug/profile')
  getMarbleProfile(@Param('idOrSlug') idOrSlug: string) {
    return this.league.getMarbleProfile(idOrSlug);
  }
}
