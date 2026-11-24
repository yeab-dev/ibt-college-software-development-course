import {
  type ExceptionFilter,
  Catch,
  type ArgumentsHost,
} from '@nestjs/common';
import type { Response } from 'express';
import { RestaurantNotFoundError } from '../restaurants/restaurant-not-found.error.js';
import { DishNotFoundError } from '../dishes/dish-not-found.error.js';
import { OrderNotFoundError } from '../orders/order-not-found.error.js';

type DomainError =
  | RestaurantNotFoundError
  | DishNotFoundError
  | OrderNotFoundError;

@Catch(RestaurantNotFoundError, DishNotFoundError, OrderNotFoundError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(err: DomainError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    res.status(404).json({
      statusCode: 404,
      error: 'Not Found',
      message: err.message,
    });
  }
}
