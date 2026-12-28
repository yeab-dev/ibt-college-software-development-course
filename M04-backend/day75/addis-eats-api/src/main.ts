import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { NotificationsListener } from './jobs/notifications.listener.js';
import express, { json, urlencoded } from 'express';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { bodyLimitErrorHandler } from './common/middleware/body-limit-error.middleware.js';
import { configureSwagger } from './swagger.setup.js';

function corsOrigins(config: ConfigService): string[] {
  // Explicit list from configuration, never `true` or `*`. An authenticated
  // API with cookies must name its origins; a wildcard is refused by browsers.
  return (config.get<string>('CORS_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

async function bootstrap() {
  // Buffer Nest's own startup lines until the pino logger is installed,
  // otherwise "Starting Nest application…" is plain text among JSON objects.
  // Body parsing is installed below so a single limit covers every route.
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.useLogger(app.get(Logger));
  app.flushLogs();

  const config = app.get(ConfigService);
  const bodyLimit = config.get<string>('BODY_LIMIT') ?? '1mb';

  // Security headers first: they are on error responses too, including the
  // 413 raised by the body parser below.
  app.use(
    helmet({
      hsts: { maxAge: 31_536_000, includeSubDomains: true },
      // A JSON API needs almost nothing from a CSP. The permissive script and
      // style sources exist only for the Swagger HTML page in development.
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
        },
      },
    }),
  );

  app.enableCors({
    origin: corsOrigins(config),
    // Bearer tokens do not need cookies. Flip this on only when cookies are
    // introduced — and then keep the explicit origin list.
    credentials: config.get<string>('CORS_CREDENTIALS') === 'true',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86_400, // cache the preflight for a day
  });
  app.use(json({ limit: bodyLimit }));
  app.use(urlencoded({ extended: true, limit: bodyLimit }));
  app.use(bodyLimitErrorHandler);
  // Magic bytes decide what a file is; the name never reaches the filesystem.
  app.use('/uploads', express.static(join(process.cwd(), 'uploads'), { dotfiles: 'deny' }));
  app.use(express.static(join(process.cwd(), 'public')));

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

  app.enableShutdownHooks();
  // Date-based jobId dedupes the sweep on every boot.
  await app.get(NotificationsListener).scheduleSweep().catch(() => undefined);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
