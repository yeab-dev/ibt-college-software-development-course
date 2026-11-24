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
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { FindDishesQuery } from '../dishes/dto/find-dishes.query.js';
import { DishesService } from '../dishes/dishes.service.js';
import { FindOrdersQuery } from '../orders/dto/find-orders.query.js';
import { OrdersService } from '../orders/orders.service.js';
import { pickFields, setLocation } from '../query.js';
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
    const page = this.restaurants.findAll(query);
    return { ...page, items: page.items.map((row) => pickFields(row, query.fields)) };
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
  create(
    @Body() dto: CreateRestaurantDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const restaurant = this.restaurants.create(dto);
    setLocation(res, 'restaurants', restaurant.id);
    return restaurant;
  }
}
