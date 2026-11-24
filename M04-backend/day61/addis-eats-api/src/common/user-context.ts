import type { Request } from 'express';
import type { RequestUser } from './roles.js';

/** Express's Request does not know about `user`; JwtStrategy.validate() supplies it. */
export interface RequestWithUser extends Request {
  user?: RequestUser;
}
