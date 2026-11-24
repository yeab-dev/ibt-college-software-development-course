import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Browsable at /docs, machine-readable at /docs-json. */
export function configureSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Addis Eats API')
    .setDescription(
      'Food delivery for Addis Ababa. Money is in whole santim, not birr: ' +
        '24000 means ETB 240.00. Phone numbers use TeleBirr format ' +
        '(09xxxxxxxx or +2519xxxxxxxx). Register, then send ' +
        '`Authorization: Bearer <accessToken>` on protected routes; the ' +
        'menu is public and orders are priced by the server.',
    )
    .setVersion('1.0')
    .addTag('auth', 'Accounts, tokens and the current user')
    .addTag('restaurants', 'Kitchens that take orders')
    .addTag('dishes', 'Items on a restaurant menu')
    .addTag('orders', 'Customer orders and their status')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'The access token from POST /auth/login',
      },
      'bearer',
    )
    // Registers the scheme but does not demand it globally: @Public() routes
    // must stay usable from the page. Each protected operation carries it.
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
  return document;
}
