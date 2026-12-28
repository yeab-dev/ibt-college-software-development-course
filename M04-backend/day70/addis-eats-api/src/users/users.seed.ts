import argon2 from 'argon2';
import type { Role } from '../common/roles.js';
import type { UserRepository } from './users.types.js';

/** Demo credentials only. A deployed app must not ship these users. */
export const DEMO_PASSWORD = 'AddisEats123!';

/**
 * Two customers own the seeded orders, a courier is assigned to three of
 * them, a restaurant manages kitchen 1, and staff can read everything.
 * Ids are assigned in array order (1..5) by the in-memory repository.
 */
export const SEEDED_USERS: Array<{
  email: string;
  roles: Role[];
  restaurantId?: number;
}> = [
  { email: 'almaz@example.com', roles: ['customer'] },
  { email: 'dawit@example.com', roles: ['customer'] },
  { email: 'courier@example.com', roles: ['courier'] },
  { email: 'kitchen@example.com', roles: ['restaurant'], restaurantId: 1 },
  { email: 'staff@example.com', roles: ['staff'] },
];

/** Hashed at startup: a committed hash of a known password is no protection. */
export async function seedUsers(repo: UserRepository): Promise<void> {
  const passwordHash = await argon2.hash(DEMO_PASSWORD);
  await Promise.all(
    SEEDED_USERS.map(({ email, roles, restaurantId }) =>
      repo.create({ email, passwordHash, roles, restaurantId }),
    ),
  );
}
