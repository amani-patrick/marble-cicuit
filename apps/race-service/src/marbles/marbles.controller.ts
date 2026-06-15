import { Controller, Get } from '@nestjs/common';
import { MARBLE_CATALOG } from '../marbles/marble-catalog';

@Controller('marbles')
export class MarblesController {
  @Get()
  list() {
    return { marbles: MARBLE_CATALOG };
  }
}
