import { Controller, Get, Query } from '@nestjs/common';
import { resolveBrand } from './brands';

@Controller('brand')
export class BrandController {
  @Get()
  getBrand(@Query('slug') slug?: string) {
    return resolveBrand(slug);
  }
}
