import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ROLES, type Role } from '../../common/roles.js';
import type { User } from '../../users/users.types.js';

/** Deliberately does not carry passwordHash or refreshHash. */
export class UserDto {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 'almaz@example.com' })
  email!: string;

  @ApiProperty({ enum: ROLES, isArray: true, example: ['customer'] })
  roles!: Role[];

  @ApiPropertyOptional({ example: 1, description: 'Kitchen this account manages' })
  restaurantId?: number;

  @ApiPropertyOptional({ example: '2026-11-24T10:00:00.000Z' })
  createdAt?: string;
}

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email,
    roles: user.roles,
    ...(user.restaurantId === undefined ? {} : { restaurantId: user.restaurantId }),
    createdAt: user.createdAt,
  };
}
