import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import Handlebars from 'handlebars';
import { formatEtb } from '../common/format-etb.js';
import { maskEmail, type SendMailInput } from '../common/mail/mailer.service.js';
import type { Order } from '../orders/orders.types.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';
import { DishesService } from '../dishes/dishes.service.js';

@Injectable()
export class NotificationsService {
  /** Per-notification idempotency: the same order never gets two emails in one process. */
  private readonly sent = new Set<number>();
  private readonly html: Handlebars.TemplateDelegate;
  private readonly text: Handlebars.TemplateDelegate;

  constructor(
    private readonly restaurants: RestaurantsService,
    private readonly dishes: DishesService,
  ) {
    this.html = Handlebars.compile(
      readFileSync(join(process.cwd(), 'templates/confirmation.html.hbs'), 'utf8'),
    );
    this.text = Handlebars.compile(
      readFileSync(join(process.cwd(), 'templates/confirmation.text.hbs'), 'utf8'),
    );
  }

  /** The recipient is the verified order owner, never a body field. */
  async compose(order: Order): Promise<SendMailInput | null> {
    if (!order.customerId || order.customerId === 0) return null;
    if (this.sent.has(order.id)) return null;

    const restaurant = this.restaurants.findOne(order.restaurantId);
    const lines = (order.lines ?? []).map((line) => ({
      quantity: line.quantity,
      name: this.dishes.findByIds([line.dishId])[0]?.name ?? `dish ${line.dishId}`,
      unitPriceFormatted: formatEtb(line.unitPriceSantim),
    }));
    const model = {
      customer: order.customer,
      id: order.id,
      restaurantName: restaurant.name,
      lines,
      totalFormatted: formatEtb(order.totalSantim),
    };
    this.sent.add(order.id);
    return {
      to: `customer${order.customerId}@addiseats.et`,
      subject: `Order #${order.id} confirmed`,
      html: this.html(model),
      text: this.text(model),
    };
  }

  async confirmationFor(order: Order): Promise<SendMailInput | null> {
    return this.compose(order);
  }

  masked(to: string): string {
    return maskEmail(to);
  }
}
