import { Injectable } from '@nestjs/common';
import { EventLoopService } from './event-loop.service.js';

@Injectable()
export class BlockingService {
  constructor(private readonly loop: EventLoopService) {}

  /** The anti-pattern, kept for the before/after measurement only. */
  runBlocking(ms?: number): { blockedMs: number; lagMs: number } {
    const started = Date.now();
    const lagMs = this.loop.block(ms);
    return { blockedMs: Date.now() - started, lagMs };
  }
}
