import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket, MessageBody, SubscribeMessage,
  WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { ORDER_STATUS_EVENT, type OrderStatusChanged } from '../common/events/order-events.js';
import type { RequestUser } from '../common/roles.js';
import { WsAuthService } from '../common/websocket/ws-auth.service.js';
import { OrderPolicy } from './order.policy.js';
import { OrdersService } from './orders.service.js';

@Injectable()
@WebSocketGateway({ namespace: '/orders', cors: { origin: true } })
export class OrdersGateway {
  private readonly logger = new Logger(OrdersGateway.name);

  @WebSocketServer() server!: Server;

  constructor(
    private readonly auth: WsAuthService,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const user = await this.auth.authenticate(client);
      client.data.user = user;
      // Bounded rooms: one per user and, for kitchens, one per restaurant.
      await client.join(`user:${user.id}`);
      if (user.restaurantId !== undefined) {
        await client.join(`restaurant:${user.restaurantId}`);
      }
    } catch {
      this.logger.warn('refused socket with invalid handshake token');
      client.disconnect(true);
    }
  }

  /** A policy check is required before joining a per-order room. */
  @SubscribeMessage('join:order')
  async joinOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { orderId: number },
  ): Promise<{ ok: true } | { ok: false }> {
    const user = client.data.user as RequestUser | undefined;
    if (!user || !Number.isInteger(body?.orderId)) return { ok: false };
    const order = this.orders.findOne(body.orderId);
    if (!this.policy.can(user, 'read', order)) return { ok: false };
    await client.join(`order:${order.id}`);
    return { ok: true };
  }

  @OnEvent(ORDER_STATUS_EVENT)
  push(e: OrderStatusChanged): void {
    this.server.to(`order:${e.orderId}`).emit('order.status', e);
    this.server.to(`user:${e.customerId}`).emit('order.status', e);
    if (e.courierId) this.server.to(`user:${e.courierId}`).emit('order.status', e);
  }
}
