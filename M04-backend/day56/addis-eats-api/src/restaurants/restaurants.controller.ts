import {
  Body,
  Controller,
  forwardRef,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { FindDishesQuery } from '../dishes/dto/find-dishes.query.js';
import { DishesService } from '../dishes/dishes.service.js';
import { FindOrdersQuery } from '../orders/dto/find-orders.query.js';
import { OrdersService } from '../orders/orders.service.js';
import { CreateRestaurantDto } from './dto/create-restaurant.dto.js';
import { FindRestaurantsQuery } from './dto/find-restaurants.query.js';
import { RestaurantsService } from './restaurants.service.js';

@Controller('restaurants')
export class RestaurantsController {
  constructor(
    private readonly restaurants: RestaurantsService,
    @Inject(forwardRef(() => DishesService))
    private readonly dishes: DishesService,
    @Inject(forwardRef(() => OrdersService))
    private readonly orders: OrdersService,
  ) {}

  @Get()
  findAll(@Query() query: FindRestaurantsQuery) {
    return this.restaurants.findAll(query);
  }

  @Get('open')
  findOpen(@Query() query: FindRestaurantsQuery) {
    return this.restaurants.findOpen(query);
  }

  @Get(':id/dishes')
  findDishes(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: FindDishesQuery,
  ) {
    this.restaurants.findOne(id);
    return this.dishes.findByRestaurant(id, query);
  }

  @Get(':id/orders')
  findOrders(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: FindOrdersQuery,
  ) {
    this.restaurants.findOne(id);
    return this.orders.findByRestaurant(id, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.restaurants.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateRestaurantDto) {
    return this.restaurants.create(dto);
  }
}
