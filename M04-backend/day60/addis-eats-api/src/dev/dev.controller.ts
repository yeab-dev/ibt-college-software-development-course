import { Controller, Get, Query } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { SlowService } from './slow.service.js';

/**
 * Dev-only probe routes. AppModule omits this controller in production, so
 * neither the six-second delay nor the fake staff check ships.
 */
@ApiExcludeController()
@Controller()
export class DevController {
  constructor(private readonly slow: SlowService) {}

  @Get('debug/slow')
  slowRoute(@Query('ms') ms?: string): Promise<{ waitedMs: number }> {
    const requested = ms === undefined ? 6000 : Number(ms);
    const delay = Number.isFinite(requested)
      ? Math.min(Math.max(requested, 0), 10_000)
      : 6000;
    return this.slow.wait(delay);
  }

  @Get('debug/staff')
  @Roles('staff')
  staffOnly(): { ok: true; role: 'staff' } {
    return { ok: true, role: 'staff' };
  }
}
