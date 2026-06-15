import { Controller, Get, Param } from '@nestjs/common';
import { CreatorService } from './creator.service';

@Controller('creators')
export class CreatorController {
  constructor(private readonly creators: CreatorService) {}

  @Get(':ref')
  getProfile(@Param('ref') ref: string) {
    return this.creators.getProfile(ref);
  }
}
