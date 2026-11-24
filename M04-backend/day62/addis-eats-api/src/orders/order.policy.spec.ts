import type { RequestUser } from '../common/roles.js';
import { OrderPolicy } from './order.policy.js';
import type { Order } from './orders.types.js';

const policy = new OrderPolicy();

const almaz: RequestUser = {
  id: 1,
  email: 'almaz@example.com',
  roles: ['customer'],
};
const courier: RequestUser = {
  id: 3,
  email: 'courier@example.com',
  roles: ['courier'],
};
const staff: RequestUser = {
  id: 5,
  email: 'staff@example.com',
  roles: ['staff'],
};

const pending: Order = {
  id: 1,
  customerId: 1,
  customer: 'Almaz',
  area: 'Bole',
  status: 'PENDING',
  restaurantId: 1,
  totalSantim: 35000,
};

describe('OrderPolicy — six rules, four refusals', () => {
  it('lets staff read any order (bypass at the top)', () => {
    expect(policy.can(staff, 'read', { ...pending, customerId: 99 })).toBe(true);
  });

  it('refuses a customer reading another customer’s order', () => {
    expect(policy.can(almaz, 'read', { ...pending, customerId: 2 })).toBe(false);
  });

  it('lets the owner cancel a PENDING order', () => {
    expect(policy.can(almaz, 'cancel', pending)).toBe(true);
  });

  it('refuses cancelling once the order is ON_THE_WAY', () => {
    expect(policy.can(almaz, 'cancel', { ...pending, status: 'ON_THE_WAY' })).toBe(false);
  });

  it('refuses a courier updating an order that is not assigned to them', () => {
    expect(
      policy.can(courier, 'updateStatus', { ...pending, courierId: 9 }),
    ).toBe(false);
  });

  it('refuses a courier updating a DELIVERED order', () => {
    expect(
      policy.can(courier, 'updateStatus', {
        ...pending,
        courierId: 3,
        status: 'DELIVERED',
      }),
    ).toBe(false);
  });
});
