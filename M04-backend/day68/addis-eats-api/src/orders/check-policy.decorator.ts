import { SetMetadata } from '@nestjs/common';
import type { OrderAction } from './order.policy.js';

export const POLICY_KEY = 'checkPolicy';

/** Attach the one policy action a handler needs; the guard does the rest. */
export const CheckPolicy = (action: OrderAction) =>
  SetMetadata(POLICY_KEY, action);
