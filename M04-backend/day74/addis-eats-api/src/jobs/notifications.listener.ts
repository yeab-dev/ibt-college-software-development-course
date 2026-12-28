import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import {
  ORDER_CONFIRMED, ORDER_STATUS, QUEUE_NAME, SWEEP_STALE,
} from '../common/jobs/job.constants.js';
import {
  ORDER_STATUS_EVENT, type OrderStatusChanged,
} from '../common/events/order-events.js';
import { currentReqId } from '../common/observability/request-context.js';

/**
 * One event, two independent consumers: the sockets push it to whoever is
 * watching, and this listener enqueues what must survive a disconnected client.
 * If Redis is down the catch keeps the HTTP request successful.
 */
@Injectable()
export class NotificationsListener {
  constructor(
    @InjectQueue(QUEUE_NAME) private readonly queue: Queue,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(NotificationsListener.name);
  }

  @OnEvent(ORDER_STATUS_EVENT)
  async onOrderStatus(e: OrderStatusChanged): Promise<void> {
    const reqId = e.reqId ?? currentReqId();
    await this.enqueue(
      ORDER_STATUS,
      { orderId: e.orderId, to: e.to, reqId },
      `order-status:${e.orderId}:${e.to}`,
      reqId,
    );
    if (e.from === e.to || e.to === 'DELIVERED') {
      await this.enqueue(
        ORDER_CONFIRMED,
        { orderId: e.orderId, reqId },
        `order-confirmed:${e.orderId}`,
        reqId,
      );
    }
  }

  private async enqueue(
    name: string, data: Record<string, unknown>, jobId: string, reqId?: string,
  ): Promise<void> {
    try {
      await this.queue.add(name, data, { jobId, attempts: 5, backoff: { type: 'exponential', delay: 1000 } });
      this.logger.info({ job: name, jobId, reqId }, 'job queued');
    } catch (error) {
      // Redis is an enhancement, never a reason to fail an order.
      this.logger.warn({ job: name, jobId, reqId, error: (error as Error).message }, 'queue unavailable');
    }
  }

  /** Date-based jobId dedupes sweeps across processes and restarts. */
  async scheduleSweep(): Promise<void> {
    const date = new Date().toISOString().slice(0, 10);
    await this.enqueue(SWEEP_STALE, { date }, `sweep-stale:${date}`, undefined);
  }
}
