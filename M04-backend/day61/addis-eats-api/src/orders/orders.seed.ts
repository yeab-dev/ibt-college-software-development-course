import type { Order } from './orders.types.js';

export const ORDER_SEED: Order[] = [
  { id: 1, customer: 'Almaz', area: 'Bole', status: 'PENDING', restaurantId: 1, totalSantim: 35000 },
  { id: 2, customer: 'Dawit', area: 'Bole', status: 'PREPARING', restaurantId: 2, totalSantim: 28000 },
  { id: 3, customer: 'Mekdes', area: 'Kazanchis', status: 'ON_THE_WAY', restaurantId: 3, totalSantim: 22000 },
  { id: 4, customer: 'Selam', area: 'Piassa', status: 'DELIVERED', restaurantId: 4, totalSantim: 31000 },
  { id: 5, customer: 'Almaz', area: 'Megenagna', status: 'PENDING', restaurantId: 5, totalSantim: 18000 },
  { id: 6, customer: 'Dawit', area: 'Bole', status: 'CANCELLED', restaurantId: 1, totalSantim: 42000 },
  { id: 7, customer: 'Mekdes', area: 'Kazanchis', status: 'PENDING', restaurantId: 3, totalSantim: 15000 },
  { id: 8, customer: 'Selam', area: 'Piassa', status: 'PREPARING', restaurantId: 4, totalSantim: 30000 },
  { id: 9, customer: 'Almaz', area: 'Bole', status: 'DELIVERED', restaurantId: 2, totalSantim: 26000 },
  { id: 10, customer: 'Dawit', area: 'Megenagna', status: 'ON_THE_WAY', restaurantId: 5, totalSantim: 19000 },
  { id: 11, customer: 'Mekdes', area: 'Bole', status: 'PENDING', restaurantId: 1, totalSantim: 33000 },
  { id: 12, customer: 'Selam', area: 'Kazanchis', status: 'CANCELLED', restaurantId: 3, totalSantim: 21000 },
  { id: 13, customer: 'Almaz', area: 'Piassa', status: 'PENDING', restaurantId: 4, totalSantim: 29000 },
  { id: 14, customer: 'Dawit', area: 'Bole', status: 'DELIVERED', restaurantId: 1, totalSantim: 37000 },
];
