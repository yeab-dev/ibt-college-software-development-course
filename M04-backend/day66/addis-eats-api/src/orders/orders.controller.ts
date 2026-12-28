import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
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
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { RequestUser } from '../common/roles.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { Response } from 'express';
import { setLocation } from '../query.js';
import { CheckPolicy } from './check-policy.decorator.js';
import { CurrentOrder } from './current-order.decorator.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { FindOrdersQuery } from './dto/find-orders.query.js';
import { OrderDto } from './dto/order.dto.js';
import { PagedOrderDto } from './dto/paged-order.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import type { Order } from './orders.types.js';
import { OrdersService } from './orders.service.js';

@ApiTags('orders')
@ApiBearerAuth('bearer')
@ApiUnauthorizedResponse({ description: 'Missing, expired or tampered Bearer token' })
@ApiForbiddenResponse({ description: 'A role or policy action the caller lacks' })
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({
    summary: 'List orders visible to the caller, with paging, filters and sorting',
  })
  @ApiOkResponse({ type: PagedOrderDto, description: 'Page of visible orders' })
  @ApiBadRequestResponse({ description: 'Invalid status, area, sort or paging value' })
  findAll(@Query() query: FindOrdersQuery, @CurrentUser() user: RequestUser) {
    return this.orders.findAll(query, user);
  }

  @Get(':id')
  @CheckPolicy('read')
  @ApiOperation({ summary: 'One order by id, only if the caller may read it' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: OrderDto })
  @ApiBadRequestResponse({ description: 'id is not an integer' })
  @ApiNotFoundResponse({
    description: 'No such order, or one the caller has no right to read — identical bodies',
  })
  findOne(@CurrentOrder() order: Order) {
    return order;
  }

  @Post()
  @ApiOperation({
    summary: 'Place an order; the owner comes from the token, the total from the dishes',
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
    @CurrentUser() user: RequestUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const order = this.orders.create(dto, user);
    setLocation(res, 'orders', order.id);
    return order;
  }

  @Patch(':id/status')
  @Roles('courier', 'staff')
  @CheckPolicy('updateStatus')
  @ApiOperation({ summary: 'Move an assigned order to the next allowed status' })
  @ApiParam({ name: 'id', type: Number, example: 3 })
  @ApiOkResponse({ type: OrderDto })
  @ApiBadRequestResponse({ description: 'Unknown status value or non-integer id' })
  @ApiNotFoundResponse({ description: 'No such order, or one the caller may not read' })
  @ApiForbiddenResponse({ description: 'Not a courier/staff, or the state forbids it' })
  @ApiConflictResponse({ description: 'That transition is not allowed' })
  updateStatus(
    @CurrentOrder() order: Order,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.orders.updateStatusLoaded(order, dto);
  }

  @Delete(':id')
  @Roles('customer', 'staff')
  @CheckPolicy('cancel')
  @ApiOperation({ summary: 'Cancel an own order while PENDING; staff may cancel any' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiNoContentResponse({ description: 'Cancelled' })
  @ApiBadRequestResponse({ description: 'id is not an integer' })
  @ApiNotFoundResponse({ description: 'No such order, or one the caller may not read' })
  @ApiForbiddenResponse({ description: 'Not a customer/staff, or not cancellable now' })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentOrder() order: Order) {
    this.orders.remove(order.id);
  }
}
