import { Injectable } from '@nestjs/common';

/** A deliberate delay, kept out of the controller so the timeout can be proved. */
@Injectable()
export class SlowService {
  async wait(ms: number): Promise<{ waitedMs: number }> {
    await new Promise((resolve) => setTimeout(resolve, ms));
    return { waitedMs: ms };
  }
}
