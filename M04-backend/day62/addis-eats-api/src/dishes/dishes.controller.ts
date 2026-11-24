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
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { setLocation } from '../query.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import { DishDto } from './dto/dish.dto.js';
import { FindDishesQuery } from './dto/find-dishes.query.js';
import { PagedDishDto } from './dto/paged-dish.dto.js';
import { DishesService } from './dishes.service.js';

@ApiTags('dishes')
@ApiUnauthorizedResponse({ description: 'Missing or invalid Bearer token on a protected route' })
@ApiForbiddenResponse({ description: 'A role the caller lacks' })
@Controller('dishes')
export class DishesController {
  constructor(private readonly dishes: DishesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List dishes, optionally filtered by restaurant' })
  @ApiOkResponse({ type: PagedDishDto })
  @ApiBadRequestResponse({ description: 'Invalid filter or paging value' })
  findAll(@Query() query: FindDishesQuery) {
    return this.dishes.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'One dish by id' })
  @ApiOkResponse({ type: DishDto })
  @ApiBadRequestResponse({ description: 'id is not an integer' })
  @ApiNotFoundResponse({ description: 'No dish with that id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dishes.findOne(id);
  }

  @ApiBearerAuth('bearer')
  @Roles('restaurant', 'staff')
  @Post()
  @ApiOperation({ summary: 'Add a dish to a restaurant menu (kitchen or staff)' })
  @ApiCreatedResponse({ type: DishDto, description: 'Created, with Location header' })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiNotFoundResponse({ description: 'Restaurant does not exist' })
  @ApiConflictResponse({ description: 'Restaurant is closed' })
  create(
    @Body() dto: CreateDishDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const dish = this.dishes.create(dto);
    setLocation(res, 'dishes', dish.id);
    return dish;
  }
}
