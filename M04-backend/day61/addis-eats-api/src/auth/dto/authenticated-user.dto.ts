import { ApiProperty } from '@nestjs/swagger';
import { ROLES, type Role } from '../../common/roles.js';

export class AuthenticatedUserDto {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 'almaz@example.com' })
  email!: string;

  @ApiProperty({ enum: ROLES, isArray: true, example: ['customer'] })
  roles!: Role[];
}
