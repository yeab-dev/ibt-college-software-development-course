import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from './auth/decorators/public.decorator.js';
import { AppService } from './app.service.js';

@ApiExcludeController()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // A load balancer polls this from one address every few seconds. Limiting it
  // makes the platform conclude the API is down and remove it from rotation.
  @Public()
  // v6 stores one metadata key per named throttler: both must be skipped.
  @SkipThrottle({ default: true, strict: true })
  @Get('health')
  health(): { ok: boolean } {
    return { ok: true };
  }
}
