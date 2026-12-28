import { Module } from '@nestjs/common';
import { InMemoryUsersRepository } from './users.repository.js';
import { seedUsers } from './users.seed.js';
import { UsersService } from './users.service.js';
import { USER_REPOSITORY } from './users.types.js';

@Module({
  providers: [
    UsersService,
    {
      provide: USER_REPOSITORY,
      useFactory: async () => {
        const repo = new InMemoryUsersRepository();
        await seedUsers(repo);
        return repo;
      },
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}
