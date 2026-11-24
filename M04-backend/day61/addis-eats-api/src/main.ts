import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { configureSwagger } from './swagger.setup.js';

async function bootstrap() {
  // Buffer Nest's own startup lines until the pino logger is installed,
  // otherwise "Starting Nest application…" is plain text among JSON objects.
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.flushLogs();

  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      stopAtFirstError: false,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  // A map of every endpoint is a map for anyone probing the API: never public.
  const document =
    process.env.NODE_ENV !== 'production' ? configureSwagger(app) : undefined;

  if (process.env.EXPORT_OPENAPI && document) {
    writeFileSync('openapi.json', JSON.stringify(document, null, 2));
    await app.close();
    return;
  }

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
