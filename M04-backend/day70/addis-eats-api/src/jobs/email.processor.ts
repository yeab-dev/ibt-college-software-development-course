import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { Inject, Injectable } from '@nestjs/common';
import { MAILER, type MailerService } from '../common/mail/mailer.service.js';
import { maskEmail } from '../common/mail/mailer.service.js';
import { ORDER_CONFIRMED, QUEUE_NAME } from '../common/jobs/job.constants.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrdersService } from '../orders/orders.service.js';

interface ConfirmationData {
  orderId: number;
  reqId?: string;
}

@Injectable()
@Processor(QUEUE_NAME)
export class EmailProcessor extends WorkerHost {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly orders: OrdersService,
    @Inject(MAILER) private readonly mailer: MailerService,
    private readonly logger: PinoLogger,
  ) {
    super();
    this.logger.setContext(EmailProcessor.name);
  }

  async process(job: Job<ConfirmationData>): Promise<void> {
    const started = Date.now();
    if (job.name !== ORDER_CONFIRMED) return;
    const order = this.orders.findOne(job.data.orderId);
    const mail = await this.notifications.confirmationFor(order);
    if (!mail) return;
    await this.mailer.send(mail);
    this.logger.info(
      {
        job: ORDER_CONFIRMED,
        jobId: job.id,
        reqId: job.data.reqId,
        orderId: order.id,
        to: maskEmail(mail.to),
        ms: Date.now() - started,
        attempts: job.attemptsMade + 1,
      },
      'job completed',
    );
  }
}
