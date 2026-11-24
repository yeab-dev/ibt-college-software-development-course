import type { Request } from 'express';
import type { RequestUser } from './roles.js';

/** Express's Request does not know about `user`; the JWT guard will own it from Day 61. */
export interface RequestWithUser extends Request {
  user?: RequestUser;
}
