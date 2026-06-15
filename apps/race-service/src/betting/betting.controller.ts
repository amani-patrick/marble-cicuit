import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
} from '@nestjs/common';
import type { PlaceBetRequest } from '@marble-circuit/shared-types';
import { BettingService } from './betting.service';

@Controller('races/:raceId/bets')
export class BettingController {
  constructor(private readonly betting: BettingService) {}

  @Post()
  placeBet(
    @Param('raceId') raceId: string,
    @Headers('x-user-id') userId: string | undefined,
    @Headers('x-creator-ref') creatorRef: string | undefined,
    @Body() body: PlaceBetRequest,
  ) {
    return this.betting.placeBet(raceId, userId || 'demo_user', body, creatorRef);
  }

  @Get('me')
  myBets(
    @Param('raceId') raceId: string,
    @Headers('x-user-id') userId: string | undefined,
  ) {
    return this.betting.getUserBets(raceId, userId || 'demo_user');
  }
}
