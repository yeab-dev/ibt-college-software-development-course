import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { RequestUser } from '../common/roles.js';
import { CreateSupportMessageDto, SupportMessageDto } from './dto/support-message.dto.js';
import { SupportService } from './support.service.js';

@ApiTags('support')
@ApiBearerAuth('bearer')
@Controller('support-messages')
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Get()
  @ApiOperation({ summary: 'Own support messages; staff sees all' })
  @ApiOkResponse({ type: [SupportMessageDto] })
  findAll(@CurrentUser() user: RequestUser) {
    return this.support.findAll(user);
  }

  @Post()
  @ApiOperation({ summary: 'Send a message; triaged by the configured AI driver' })
  @ApiCreatedResponse({ type: SupportMessageDto })
  create(@Body() dto: CreateSupportMessageDto, @CurrentUser() user: RequestUser) {
    return this.support.create(dto, user);
  }
}
