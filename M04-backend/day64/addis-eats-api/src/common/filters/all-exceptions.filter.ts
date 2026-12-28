import {
  Catch,
  type ArgumentsHost,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DishNotOnMenuError } from '../../orders/dish-not-on-menu.error.js';
import { InvalidTransitionError } from '../../orders/invalid-transition.error.js';
import { OrderNotFoundError } from '../../orders/order-not-found.error.js';
import { DishNotFoundError } from '../../dishes/dish-not-found.error.js';
import { RestaurantClosedError } from '../../restaurants/restaurant-closed.error.js';
import { RestaurantNotFoundError } from '../../restaurants/restaurant-not-found.error.js';

interface Translated {
  status: number;
  message: unknown;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const { status, message } = this.translate(exception);
    if (status >= 500) this.logger.error(exception);

    const header = req.headers['x-request-id'];
    res.status(status).json({
      statusCode: status,
      message,
      path: req.url,
      timestamp: new Date().toISOString(),
      requestId: Array.isArray(header) ? header[0] ?? null : header ?? null,
    });
  }

  private translate(exception: unknown): Translated {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const message =
        typeof body === 'object' &&
        body !== null &&
        'message' in body
          ? (body as { message: unknown }).message
          : exception.message;
      return { status: exception.getStatus(), message };
    }

    // express.json() throws a plain Error with type `entity.too.large`, not an
    // HttpException. Translate it here so a 5 MB body keeps the API's error
    // shape instead of becoming an anonymous 500.
    if (
      typeof exception === 'object' &&
      exception !== null &&
      'type' in exception &&
      (exception as { type?: unknown }).type === 'entity.too.large'
    ) {
      return { status: 413, message: 'Payload too large' };
    }

    if (exception instanceof OrderNotFoundError) {
      return { status: 404, message: exception.message };
    }
    if (exception instanceof RestaurantNotFoundError) {
      return { status: 404, message: exception.message };
    }
    if (exception instanceof DishNotFoundError) {
      return { status: 404, message: exception.message };
    }
    if (exception instanceof RestaurantClosedError) {
      return { status: 409, message: exception.message };
    }
    if (exception instanceof DishNotOnMenuError) {
      return { status: 409, message: exception.message };
    }
    if (exception instanceof InvalidTransitionError) {
      return { status: 409, message: exception.message };
    }

    // Never leak an unrecognised error's message: it may contain a path,
    // a query, or another customer's data. The log has the detail.
    return { status: 500, message: 'Internal server error' };
  }
}
