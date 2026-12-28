import type { RedisOptions } from 'ioredis';

/** Parse REDIS_URL into ioredis options; avoid a string field ioredis ignores. */
export function redisOptions(url: string): RedisOptions {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    ...(parsed.username ? { username: parsed.username } : {}),
    ...(parsed.password ? { password: parsed.password } : {}),
  };
}
