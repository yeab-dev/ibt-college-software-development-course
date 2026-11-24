import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { setLocation } from '../query.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { FindOrdersQuery } from './dto/find-orders.query.js';
import { OrderDto } from './dto/order.dto.js';
import { PagedOrderDto } from './dto/paged-order.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { OrdersService } from './orders.service.js';

@ApiTags('orders')
@ApiBearerAuth('bearer')
@ApiUnauthorizedResponse({ description: 'Missing, expired or tampered Bearer token' })
@ApiForbiddenResponse({ description: 'A role the caller lacks' })
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({
    summary: 'List orders with paging, status/area filters and sorting',
  })
  @ApiOkResponse({ type: PagedOrderDto, description: 'Page of orders' })
  @ApiBadRequestResponse({ description: 'Invalid status, area, sort or paging value' })
  findAll(@Query() query: FindOrdersQuery) {
    return this.orders.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One order by id' })
  @ApiOkResponse({ type: OrderDto })
  @ApiBadRequestResponse({ description: 'id is not an integer' })
  @ApiNotFoundResponse({ description: 'No order with that id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.orders.findOne(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Place an order; totalSantim is computed from the dishes',
  })
  @ApiCreatedResponse({ type: OrderDto, description: 'Created, with Location header' })
  @ApiBadRequestResponse({
    description: 'Validation failed, including lines.0.dishId',
  })
  @ApiNotFoundResponse({ description: 'Restaurant or dish does not exist' })
  @ApiConflictResponse({
    description: 'Restaurant is closed, or a dish belongs to another menu',
  })
  @Header('Cache-Control', 'no-store')
  create(
    @Body() dto: CreateOrderDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const order = this.orders.create(dto);
    setLocation(res, 'orders', order.id);
    return order;
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Move an order to the next allowed status' })
  @ApiOkResponse({ type: OrderDto })
  @ApiBadRequestResponse({ description: 'Unknown status value' })
  @ApiNotFoundResponse({ description: 'No order with that id' })
  @ApiConflictResponse({ description: 'That transition is not allowed' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.orders.updateStatus(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an order; a second call is still 204' })
  @ApiNoContentResponse({ description: 'Deleted, or already absent' })
  @ApiBadRequestResponse({ description: 'id is not an integer' })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    this.orders.remove(id);
  }
}
