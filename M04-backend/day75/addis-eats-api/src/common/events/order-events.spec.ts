import { OrderPolicy } from '../../orders/order.policy.js';
import { ORDER_STATUS_EVENT } from './order-events.js';

describe('event contract', () => {
  it('names the event the service emits', () => {
    expect(ORDER_STATUS_EVENT).toBe('order.status.changed');
  });

  it('keeps the policy reusable outside HTTP', () => {
    const policy = new OrderPolicy();
    expect(policy.can(
      { id: 1, email: 'a@b.et', roles: ['customer'] },
      'read',
      { id: 1, customerId: 1, customer: 'A', area: 'Bole', status: 'PENDING', restaurantId: 1, totalSantim: 1 },
    )).toBe(true);
  });
});
