import Joi from 'joi';

export const configSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test', 'docs').default('development'),
  PORT: Joi.number().default(3000),
  CORS_ORIGINS: Joi.string().allow('').default('http://localhost:3000'),
  CORS_CREDENTIALS: Joi.string().valid('true', 'false').default('false'),
  BODY_LIMIT: Joi.string().default('2mb'),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_TTL: Joi.string().default('15m'),
  JWT_REFRESH_TTL: Joi.string().default('7d'),
  JWT_ISSUER: Joi.string().default('addis-eats'),
  WEB_ORIGIN: Joi.string().uri().required(),
  REDIS_URL: Joi.string().uri().required(),
  UPLOAD_DIR: Joi.string().default('./uploads'),
  MAIL_DRIVER: Joi.string().valid('console', 'smtp', 'broken').default('console'),
  AI_DRIVER: Joi.string().valid('fake', 'openai').default('fake'),
  OPENAI_API_KEY: Joi.string().allow('').default(''),
  OPENAI_MODEL: Joi.string().default('gpt-4o-mini'),
  MAIL_DIR: Joi.string().default('./tmp/mail'),
  SMTP_HOST: Joi.string().allow('').default(''),
  SMTP_PORT: Joi.number().default(587),
  LOG_LEVEL: Joi.string().default('info'),
});

/** @nestjs/config v12 expects a Standard Schema object for `validationSchema`;
 * Joi exposes `validate()` instead, so bridge through the `validate` hook. */
export function validateConfig(config: Record<string, unknown>): Record<string, unknown> {
  const { error, value } = configSchema.validate(config, {
    abortEarly: false,
    allowUnknown: true,
  });
  if (error) throw error;
  return value as Record<string, unknown>;
}
