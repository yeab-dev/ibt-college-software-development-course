import {
  Body,
  Controller,
  forwardRef,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { BadRequestException, Inject } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { assertImage, STORAGE, type StorageService } from '../common/storage/storage.service.js';
import { UploadedFile, type UploadedImage } from '../common/storage/image-upload.decorator.js';
import { CheckImagePolicy } from '../common/storage/image-policy.guard.js';
import { DishDto } from '../dishes/dto/dish.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ParseAreaPipe } from '../common/pipes/parse-area.pipe.js';
import { FindDishesQuery } from '../dishes/dto/find-dishes.query.js';
import { PagedDishDto } from '../dishes/dto/paged-dish.dto.js';
import { DishesService } from '../dishes/dishes.service.js';
import { FindOrdersQuery } from '../orders/dto/find-orders.query.js';
import { PagedOrderDto } from '../orders/dto/paged-order.dto.js';
import { OrdersService } from '../orders/orders.service.js';
import { pickFields, setLocation } from '../query.js';
import { AreaSummaryDto } from './dto/area-summary.dto.js';
import { CreateRestaurantDto } from './dto/create-restaurant.dto.js';
import { FindRestaurantsQuery } from './dto/find-restaurants.query.js';
import { PagedRestaurantDto } from './dto/paged-restaurant.dto.js';
import { RestaurantDto } from './dto/restaurant.dto.js';
import { AREAS, type Area } from './restaurant.types.js';
import { RestaurantsService } from './restaurants.service.js';

@ApiTags('restaurants')
@ApiUnauthorizedResponse({ description: 'Missing or invalid Bearer token on a protected route' })
@ApiForbiddenResponse({ description: 'A role the caller lacks' })
@Controller('restaurants')
export class RestaurantsController {
  constructor(
    private readonly restaurants: RestaurantsService,
    @Inject(forwardRef(() => DishesService))
    private readonly dishes: DishesService,
    @Inject(forwardRef(() => OrdersService))
    private readonly orders: OrdersService,
    @Inject(STORAGE) private readonly storage: StorageService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List restaurants with area/open filters, sorting and sparse fields',
  })
  @ApiOkResponse({ type: PagedRestaurantDto })
  @ApiBadRequestResponse({ description: 'Invalid filter, sort, fields or paging value' })
  findAll(@Query() query: FindRestaurantsQuery) {
    const page = this.restaurants.findAll(query);
    return {
      ...page,
      items: page.items.map((row) => pickFields(row, query.fields)),
    };
  }

  /** ParseAreaPipe is bound to this one query argument, not to the whole DTO. */
  @Public()
  @Get('by-area')
  @ApiOperation({ summary: 'Count restaurants in one area (case-insensitive)' })
  @ApiQuery({
    name: 'area',
    enum: AREAS,
    required: true,
    description: 'bole and BOLE both become Bole; adama is a 400',
  })
  @ApiOkResponse({ type: AreaSummaryDto })
  @ApiBadRequestResponse({ description: 'Unknown area, or area omitted' })
  byArea(@Query('area', ParseAreaPipe) area: Area) {
    const page = this.restaurants.findAll({
      area: [area],
      limit: 50,
      offset: 0,
      sort: 'name',
    });
    return {
      area,
      total: page.total,
      restaurants: page.items.map(({ id, name }) => ({ id, name })),
    };
  }

  @Public()
  @Get(':id/dishes')
  @ApiOperation({ summary: 'Menu of one restaurant' })
  @ApiOkResponse({ type: PagedDishDto })
  @ApiBadRequestResponse({ description: 'id or paging value is invalid' })
  @ApiNotFoundResponse({ description: 'No restaurant with that id' })
  findDishes(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: FindDishesQuery,
  ) {
    this.restaurants.findOne(id);
    return this.dishes.findByRestaurant(id, query);
  }

  @ApiBearerAuth('bearer')
  @Get(':id/orders')
  @ApiOperation({ summary: 'Orders placed at one restaurant' })
  @ApiOkResponse({ type: PagedOrderDto })
  @ApiBadRequestResponse({ description: 'id or filter is invalid' })
  @ApiNotFoundResponse({ description: 'No restaurant with that id' })
  findOrders(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: FindOrdersQuery,
  ) {
    this.restaurants.findOne(id);
    return this.orders.findByRestaurant(id, query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'One restaurant by id' })
  @ApiOkResponse({ type: RestaurantDto })
  @ApiBadRequestResponse({ description: 'id is not an integer' })
  @ApiNotFoundResponse({ description: 'No restaurant with that id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.restaurants.findOne(id);
  }

  @ApiBearerAuth('bearer')
  @Roles('staff')
  @Post()
  @ApiOperation({ summary: 'Add a restaurant (staff only)' })
  @ApiCreatedResponse({ type: RestaurantDto, description: 'Created, with Location header' })
  @ApiBadRequestResponse({ description: 'Validation failed, including an unknown area' })
  create(
    @Body() dto: CreateRestaurantDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const restaurant = this.restaurants.create(dto);
    setLocation(res, 'restaurants', restaurant.id);
    return restaurant;
  }

  @ApiBearerAuth('bearer')
  @Roles('restaurant', 'staff')
  @CheckImagePolicy('restaurant')
  @Post(':id/image')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload a restaurant image; bytes are checked with magic numbers' })
  @ApiOkResponse({ type: RestaurantDto })
  @ApiBadRequestResponse({ description: 'Missing file' })
  @ApiNotFoundResponse({ description: 'No such restaurant, or one the caller may not manage' })
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('File is required');
    assertImage(file.buffer);
    const stored = await this.storage.saveImage('restaurants', file.buffer);
    return this.restaurants.setImage(id, stored.url, stored.thumbUrl, stored.key, stored.thumbKey);
  }
}
