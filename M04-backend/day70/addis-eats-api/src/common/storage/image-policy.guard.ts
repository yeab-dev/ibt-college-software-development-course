import {
  CanActivate, ExecutionContext, Injectable, NotFoundException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DishesService } from '../../dishes/dishes.service.js';
import { RestaurantsService } from '../../restaurants/restaurants.service.js';
import type { RequestUser } from '../roles.js';
import type { RequestWithUser } from '../user-context.js';

export const IMAGE_POLICY = 'imagePolicy';
export type ImageTarget = 'restaurant' | 'dish';
export const CheckImagePolicy = (target: ImageTarget) => SetMetadata(IMAGE_POLICY, target);

@Injectable()
export class ImagePolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly restaurants: RestaurantsService,
    private readonly dishes: DishesService,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const target = this.reflector.getAllAndOverride<ImageTarget>(IMAGE_POLICY, [
      ctx.getHandler(), ctx.getClass(),
    ]);
    if (!target) return true;
    const req = ctx.switchToHttp().getRequest<RequestWithUser & { params: { id: string } }>();
    const user = req.user as RequestUser;
    const id = Number(req.params.id);
    if (user.roles.includes('staff')) return true;
    if (!user.roles.includes('restaurant')) throw new NotFoundException('Not found');

    // Deliberately 404 for a resource the caller may not manage: no enumeration.
    if (target === 'restaurant') {
      if (this.restaurants.findOne(id).id !== user.restaurantId) {
        throw new NotFoundException('Not found');
      }
    } else {
      const dish = this.dishes.findByIds([id])[0];
      if (!dish || dish.restaurantId !== user.restaurantId) {
        throw new NotFoundException('Not found');
      }
    }
    return true;
  }
}
