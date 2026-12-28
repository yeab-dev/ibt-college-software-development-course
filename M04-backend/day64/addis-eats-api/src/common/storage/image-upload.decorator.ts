import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

/** The raw multipart file from Fastify/Express's file filter, already size-capped. */
export const UploadedFile = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UploadedImage | undefined =>
    ctx.switchToHttp().getRequest<Request & { file?: UploadedImage }>().file,
);
