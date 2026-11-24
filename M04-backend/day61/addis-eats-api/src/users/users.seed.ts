import argon2 from 'argon2';
import type { Role } from '../common/roles.js';
import type { UserRepository } from './users.types.js';

/** Demo credentials only. A deployed app must not ship these users. */
export const DEMO_PASSWORD = 'AddisEats123!';

const SEEDED: Array<{ email: string; roles: Role[] }> = [
  { email: 'almaz@example.com', roles: ['customer'] },
  { email: 'courier@example.com', roles: ['courier'] },
  { email: 'kitchen@example.com', roles: ['restaurant'] },
  { email: 'staff@example.com', roles: ['staff'] },
];

/** Hashed at startup: a committed hash of a known password is no protection. */
export async function seedUsers(repo: UserRepository): Promise<void> {
  const passwordHash = await argon2.hash(DEMO_PASSWORD);
  await Promise.all(
    SEEDED.map(({ email, roles }) =>
      repo.create({ email, passwordHash, roles }),
    ),
  );
}
