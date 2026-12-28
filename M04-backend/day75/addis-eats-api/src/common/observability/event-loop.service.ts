import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { monitorEventLoopDelay } from 'node:perf_hooks';

/** Day 68: watch the loop instead of guessing that it is free. */
@Injectable()
export class EventLoopService implements OnModuleInit {
  private readonly logger = new Logger(EventLoopService.name);
  private lagMs = 0;

  onModuleInit(): void {
    const histogram = monitorEventLoopDelay({ resolution: 20 });
    histogram.enable();
    setInterval(() => {
      this.lagMs = Math.round(histogram.mean / 1e6);
      histogram.reset();
      if (this.lagMs > 200) {
        this.logger.warn({ eventLoopLagMs: this.lagMs }, 'event loop lag high');
      }
    }, 10_000).unref();
  }

  /** Deliberately blocks for ~700ms, to prove the lag metric on the demo route. */
  block(ms = 700): number {
    const until = Date.now() + ms;
    while (Date.now() < until) { /* busy */ }
    return this.lagMs;
  }

  currentLagMs(): number {
    return this.lagMs;
  }
}
