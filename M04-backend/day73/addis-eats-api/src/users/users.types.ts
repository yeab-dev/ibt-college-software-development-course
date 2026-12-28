import type { Role } from '../common/roles.js';

/** The stored record. passwordHash and refreshHash never leave the repository. */
export interface User {
  readonly id: number;
  email: string;
  passwordHash: string;
  roles: Role[];
  /** Which kitchen this account manages. Needed for restaurant ownership. */
  restaurantId?: number;
  refreshHash?: string | null;
  readonly createdAt: string;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  roles?: Role[];
  restaurantId?: number;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository {
  findByEmail(email: string): Promise<User | undefined>;
  findById(id: number): Promise<User | undefined>;
  create(input: CreateUserInput): Promise<User>;
  setRefreshHash(id: number, hash: string | null): Promise<void>;
}
