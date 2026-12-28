import { AsyncLocalStorage } from 'node:async_hooks';

/** Carries the HTTP request id into background jobs without passing it through every signature. */
export const requestContext = new AsyncLocalStorage<{ reqId?: string }>();

export function currentReqId(): string | undefined {
  return requestContext.getStore()?.reqId;
}

export function withReqId<T>(reqId: string | undefined, fn: () => T): T {
  return requestContext.run({ reqId }, fn);
}
