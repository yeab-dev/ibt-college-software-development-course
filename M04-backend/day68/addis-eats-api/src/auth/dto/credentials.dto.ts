import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

/** Shared shape: registration and login validate the same way. */
export class CredentialsDto {
  /** Address used as the identity key, stored lower-cased. @example almaz@example.com */
  @IsEmail()
  @MaxLength(120)
  email!: string;

  /** At least eight characters. Hashed with argon2id before storage. @example CorrectHorse9 */
  @IsString()
  @MinLength(8)
  @MaxLength(200)
  password!: string;
}

export class RegisterDto extends CredentialsDto {}
export class LoginDto extends CredentialsDto {}
