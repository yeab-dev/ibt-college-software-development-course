import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiCreatedResponse } from '@nestjs/swagger';
import type { RequestWithUser } from '../common/user-context.js';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { LoginDto, RegisterDto } from './dto/credentials.dto.js';
import { RefreshDto } from './dto/refresh.dto.js';
import { AuthenticatedUserDto } from './dto/authenticated-user.dto.js';
import { TokenPairDto } from './dto/token-pair.dto.js';
import { UserDto } from './dto/user.dto.js';

/** Three endpoints are public: you cannot have a token before you have one. `/me` is not. */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ strict: { ttl: 3_600_000, limit: 3 } })
  @Post('register')
  @ApiOperation({ summary: 'Create an account; the password hash is never returned' })
  @ApiCreatedResponse({ type: UserDto })
  @ApiBadRequestResponse({ description: 'Invalid email or password shape' })
  @ApiConflictResponse({ description: 'Email already registered' })
  @ApiTooManyRequestsResponse({ description: 'Three registrations per hour' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Throttle({ strict: { ttl: 900_000, limit: 5 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange credentials for access and refresh tokens' })
  @ApiOkResponse({ type: TokenPairDto })
  @ApiBadRequestResponse({ description: 'Invalid email or password shape' })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials — one message for both failures' })
  @ApiTooManyRequestsResponse({ description: 'Five attempts per 15 minutes' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @Throttle({ strict: { ttl: 900_000, limit: 5 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate both tokens using a valid refresh token' })
  @ApiOkResponse({ type: TokenPairDto })
  @ApiBadRequestResponse({ description: 'Refresh token missing' })
  @ApiUnauthorizedResponse({ description: 'Unknown, expired or replayed refresh token' })
  @ApiTooManyRequestsResponse({ description: 'Five attempts per 15 minutes' })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto);
  }

  @ApiBearerAuth('bearer')
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear the stored refresh hash — logout' })
  @ApiNoContentResponse({ description: 'Refresh token invalidated' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid Bearer token' })
  logout(@Req() req: RequestWithUser) {
    return this.auth.logout(req.user!.id);
  }

  @ApiBearerAuth('bearer')
  @Get('me')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'The user carried by a valid access token' })
  @ApiOkResponse({ type: AuthenticatedUserDto })
  @ApiUnauthorizedResponse({ description: 'Missing, expired or tampered Bearer token' })
  me(@Req() req: RequestWithUser) {
    return req.user;
  }
}
