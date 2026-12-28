import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import argon2 from 'argon2';
import { DISH_SEED } from '../dishes/dishes.seed.js';
import type { Dish } from '../dishes/dish.types.js';
import { ORDER_SEED } from '../orders/orders.seed.js';
import type { Order } from '../orders/orders.types.js';
import { SEED } from '../restaurants/restaurants.seed.js';
import type { Restaurant } from '../restaurants/restaurant.types.js';
import { DEMO_PASSWORD, SEEDED_USERS } from '../users/users.seed.js';

/**
 * Idempotent demo seed. In-memory repositories are initialised from their
 * seed modules on every boot; this script writes the demo artifacts and
 * verifies the hashed demo users so `npm run seed` can be run twice safely.
 */
const TINY_WEBP = Buffer.from(
  'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64',
);

async function main(): Promise<void> {
  const hash = await argon2.hash(DEMO_PASSWORD);
  if (!hash.startsWith('$argon2')) throw new Error('hashing failed');
  if (SEEDED_USERS.length !== 5) throw new Error('seed user count changed');
  if (SEED.length !== 5 || DISH_SEED.length !== 8 || ORDER_SEED.length !== 14) {
    throw new Error('seed fixture count changed');
  }

  const uploads = join(process.cwd(), 'uploads');
  await mkdir(join(uploads, 'restaurants'), { recursive: true });
  await mkdir(join(uploads, 'dishes'), { recursive: true });
  await writeFile(join(uploads, 'restaurants', 'seed.webp'), TINY_WEBP);
  await writeFile(join(uploads, 'dishes', 'seed.webp'), TINY_WEBP);

  const restaurants: Restaurant[] = SEED;
  const dishes: Dish[] = DISH_SEED;
  const orders: Order[] = ORDER_SEED;
  console.log(
    JSON.stringify({
      seeded: true,
      users: SEEDED_USERS.length,
      restaurants: restaurants.length,
      dishes: dishes.length,
      orders: orders.length,
      demoPassword: DEMO_PASSWORD,
    }),
  );
}

await main();
