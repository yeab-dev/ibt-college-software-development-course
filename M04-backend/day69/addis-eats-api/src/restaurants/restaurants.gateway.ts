import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server } from 'socket.io';
import { DISH_UPDATED_EVENT, type DishUpdated } from '../common/events/order-events.js';

@Injectable()
@WebSocketGateway({ namespace: '/orders', cors: { origin: true } })
export class RestaurantsGateway {
  @WebSocketServer() server!: Server;

  @OnEvent(DISH_UPDATED_EVENT)
  push(e: DishUpdated): void {
    // Only the owning kitchen's room. Never server.emit(): that would leak
    // one restaurant's prices to every connected device.
    this.server.to(`restaurant:${e.restaurantId}`).emit('dish.updated', e);
  }
}
