import { AREAS, type Area } from '../orders/orders.types.js';

export { AREAS };
export type { Area };

export interface Restaurant {
  readonly id: number;
  name: string;
  area: Area;
  isOpen: boolean;
}
