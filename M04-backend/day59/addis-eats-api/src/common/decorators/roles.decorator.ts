import { SetMetadata } from '@nestjs/common';
import type { Role } from '../roles.js';

export const ROLES_KEY = 'roles';

/** Writes metadata. RolesGuard reads it back with the Reflector. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
