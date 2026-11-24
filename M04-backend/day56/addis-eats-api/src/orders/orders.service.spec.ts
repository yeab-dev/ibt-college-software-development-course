import { Test, TestingModule } from '@nestjs/testing';
import { ORDER_REPOSITORY, type OrderRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

describe('OrdersService', () => {
  let service: OrdersService;

  const repository: OrderRepository = {
    all: () => [],
    byId: () => undefined,
    save: (order) => ({ id: 1, ...order }),
    replace: (order) => order,
    remove: () => false,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: ORDER_REPOSITORY, useValue: repository },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
