import { Injectable } from '@nestjs/common';
import type {
  CreateUserInput,
  User,
  UserRepository,
} from './users.types.js';

/** In-memory for the course; Module 5 swaps in PostgreSQL behind the same interface. */
@Injectable()
export class InMemoryUsersRepository implements UserRepository {
  private readonly users: User[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<User | undefined> {
    return this.users.find((user) => user.email === email.toLowerCase());
  }

  async findById(id: number): Promise<User | undefined> {
    return this.users.find((user) => user.id === id);
  }

  async create(input: CreateUserInput): Promise<User> {
    const user: User = {
      id: this.nextId++,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      roles: input.roles ?? ['customer'],
      restaurantId: input.restaurantId,
      refreshHash: null,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    return user;
  }

  async setRefreshHash(id: number, hash: string | null): Promise<void> {
    const user = await this.findById(id);
    if (user) user.refreshHash = hash;
  }
}
