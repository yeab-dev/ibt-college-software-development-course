import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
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
import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { assertImage, STORAGE, type StorageService } from '../common/storage/storage.service.js';
import { UploadedFile, type UploadedImage } from '../common/storage/image-upload.decorator.js';
import { CheckImagePolicy } from '../common/storage/image-policy.guard.js';
import { UpdateDishDto } from './dto/update-dish.dto.js';
import { Inject } from '@nestjs/common';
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
  constructor(
    private readonly dishes: DishesService,
    @Inject(STORAGE) private readonly storage: StorageService,
  ) {}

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

  @ApiBearerAuth('bearer')
  @Roles('restaurant', 'staff')
  @CheckImagePolicy('dish')
  @Patch(':id')
  @ApiOperation({ summary: 'Edit a dish (owning kitchen or staff)' })
  @ApiOkResponse({ type: DishDto })
  @ApiBadRequestResponse({ description: 'Validation failed, including mass-assigned restaurantId' })
  @ApiNotFoundResponse({ description: 'No such dish, or one the caller may not manage' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDishDto) {
    return this.dishes.update(id, dto);
  }

  @ApiBearerAuth('bearer')
  @Roles('restaurant', 'staff')
  @CheckImagePolicy('dish')
  @Post(':id/image')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload a dish image; bytes are checked with magic numbers' })
  @ApiOkResponse({ type: DishDto })
  @ApiBadRequestResponse({ description: 'Missing file' })
  @ApiNotFoundResponse({ description: 'No such dish, or one the caller may not manage' })
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('File is required');
    assertImage(file.buffer); // 422 on a disguised .php, before sharp ever sees it
    const stored = await this.storage.saveImage('dishes', file.buffer);
    return this.dishes.setImage(id, stored.url, stored.thumbUrl, stored.key, stored.thumbKey);
  }
}
