import { Controller, Get } from '@nestjs/common';
import { JackpotService } from './jackpot.service';

@Controller('jackpot')
export class JackpotController {
  constructor(private readonly jackpot: JackpotService) {}

  @Get()
  getState() {
    return this.jackpot.getState();
  }
}
