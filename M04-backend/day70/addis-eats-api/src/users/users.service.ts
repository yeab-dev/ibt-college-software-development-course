import { Inject, Injectable } from '@nestjs/common';
import {
  USER_REPOSITORY,
  type CreateUserInput,
  type User,
  type UserRepository,
} from './users.types.js';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly repo: UserRepository,
  ) {}

  findByEmail(email: string): Promise<User | undefined> {
    return this.repo.findByEmail(email.toLowerCase());
  }

  findById(id: number): Promise<User | undefined> {
    return this.repo.findById(id);
  }

  create(input: CreateUserInput): Promise<User> {
    return this.repo.create(input);
  }

  setRefreshHash(id: number, hash: string | null): Promise<void> {
    return this.repo.setRefreshHash(id, hash);
  }
}
