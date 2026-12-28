import { Controller, Get, Query } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Roles } from '../decorators/roles.decorator.js';
import { BlockingService } from './blocking.service.js';
import { EventLoopService } from './event-loop.service.js';

@ApiExcludeController()
@Roles('staff')
@Controller('internal/loop')
export class BlockController {
  constructor(
    private readonly blocking: BlockingService,
    private readonly loop: EventLoopService,
  ) {}

  @Get('lag')
  lag(): { lagMs: number } {
    return { lagMs: this.loop.currentLagMs() };
  }

  @Get('block')
  block(@Query('ms') ms?: string): { blockedMs: number; lagMs: number } {
    const n = Number(ms ?? 700);
    return this.blocking.runBlocking(Number.isFinite(n) ? Math.min(Math.max(n, 50), 2000) : 700);
  }
}
