import { ApiProperty } from '@nestjs/swagger';

export class TokenPairDto {
  /** Short-lived; send as `Authorization: Bearer <token>`. @example eyJhbGciOiJIUzI1NiJ9... */
  @ApiProperty({ description: 'Access token, valid for 15 minutes by default' })
  accessToken!: string;

  /** Long-lived; send only to /auth/refresh. @example eyJhbGciOiJIUzI1NiJ9... */
  @ApiProperty({ description: 'Refresh token, valid for 7 days' })
  refreshToken!: string;
}
