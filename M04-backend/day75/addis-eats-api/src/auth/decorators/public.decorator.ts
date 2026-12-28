import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Opt out of the globally registered JwtAuthGuard. Protected is the default. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
