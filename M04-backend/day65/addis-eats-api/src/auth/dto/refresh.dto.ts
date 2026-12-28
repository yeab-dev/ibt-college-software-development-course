import { IsString, MinLength } from 'class-validator';

export class RefreshDto {
  /** The refresh token from login or the previous refresh. @example eyJhbGciOiJIUzI1NiJ9... */
  @IsString()
  @MinLength(10)
  refreshToken!: string;
}
