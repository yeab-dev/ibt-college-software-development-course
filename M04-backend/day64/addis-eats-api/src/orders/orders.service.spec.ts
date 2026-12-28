import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PinoLogger } from 'nestjs-pino';
import { DishesService } from '../dishes/dishes.service.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { InvalidTransitionError } from './invalid-transition.error.js';
import { ORDER_REPOSITORY, type OrderRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import type { Order } from './orders.types.js';

describe('OrdersService', () => {
  let service: OrdersService;
  let rows: Map<number, Order>;

  const repository: OrderRepository = {
    all: () => [...rows.values()],
    byId: (id) => rows.get(id),
    save: (order) => {
      const id = Math.max(0, ...rows.keys()) + 1;
      const saved: Order = { id, ...order };
      rows.set(id, saved);
      return saved;
    },
    replace: (order) => {
      rows.set(order.id, order);
      return order;
    },
    remove: (id) => rows.delete(id),
  };

  beforeEach(async () => {
    rows = new Map([
      [
        1,
        {
          id: 1,
          customerId: 1,
          customer: 'Almaz',
          area: 'Bole',
          status: 'PENDING',
          restaurantId: 1,
          totalSantim: 1000,
        },
      ],
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: ORDER_REPOSITORY, useValue: repository },
        {
          provide: RestaurantsService,
          useValue: {
            findOne: () => ({ id: 1, area: 'Bole', isOpen: true }),
          },
        },
        {
          provide: DishesService,
          useValue: {
            findByIds: () => [
              { id: 7, restaurantId: 1, name: 'Kitfo', priceSantim: 31000 },
            ],
          },
        },
        { provide: PinoLogger, useValue: { info: () => undefined } },
        { provide: EventEmitter2, useValue: { emit: () => undefined } },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('prices the order on the server, ignoring any client total', () => {
    const dto = Object.assign(new CreateOrderDto(), {
      customer: 'Almaz',
      area: 'Bole',
      restaurantId: 1,
      telebirrPhone: '0912345678',
      lines: [{ dishId: 7, quantity: 2 }],
      totalSantim: 1,
    });

    const order = service.create(dto, {
      id: 1,
      email: 'almaz@example.com',
      roles: ['customer'],
    });
    expect(order.customerId).toBe(1);
    expect(order.totalSantim).toBe(62000);
    expect(order.lines).toHaveLength(1);
  });

  it('rejects an illegal transition with InvalidTransitionError', () => {
    const dto = Object.assign(new UpdateStatusDto(), { status: 'DELIVERED' });
    expect(() => service.updateStatus(1, dto)).toThrow(InvalidTransitionError);
  });
});
