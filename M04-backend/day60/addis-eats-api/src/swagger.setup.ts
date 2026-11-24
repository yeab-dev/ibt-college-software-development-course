import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Browsable at /docs, machine-readable at /docs-json. */
export function configureSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Addis Eats API')
    .setDescription(
      'Food delivery for Addis Ababa. Money is in whole santim, not birr: ' +
        '24000 means ETB 240.00. Phone numbers use TeleBirr format ' +
        '(09xxxxxxxx or +2519xxxxxxxx). Every route needs the x-api-key header; ' +
        'orders are priced by the server from the dishes on the menu.',
    )
    .setVersion('1.0')
    .addTag('restaurants', 'Kitchens that take orders')
    .addTag('dishes', 'Items on a restaurant menu')
    .addTag('orders', 'Customer orders and their status')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'api-key')
    // Without this the scheme exists but Swagger UI shows no Authorize button,
    // so a stranger using Try it out cannot satisfy the global API-key gate.
    .addSecurityRequirements('api-key')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
  return document;
}
