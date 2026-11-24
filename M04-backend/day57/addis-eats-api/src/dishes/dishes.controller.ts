import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { setLocation } from '../query.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import { FindDishesQuery } from './dto/find-dishes.query.js';
import { DishesService } from './dishes.service.js';

@Controller('dishes')
export class DishesController {
  constructor(private readonly dishes: DishesService) {}

  @Get()
  findAll(@Query() query: FindDishesQuery) {
    return this.dishes.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dishes.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateDishDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const dish = this.dishes.create(dto);
    setLocation(res, 'dishes', dish.id);
    return dish;
  }
}
