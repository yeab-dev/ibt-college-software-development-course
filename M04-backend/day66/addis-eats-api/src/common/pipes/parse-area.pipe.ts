import {
  BadRequestException,
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import { AREAS, type Area } from '../../restaurants/restaurant.types.js';

/** Stage 4: bound to one query argument. Shape and normalisation only. */
@Injectable()
export class ParseAreaPipe implements PipeTransform<string, Area> {
  transform(value: string, metadata: ArgumentMetadata): Area {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestException(`${metadata.data ?? 'area'} is required`);
    }

    const normalised =
      value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    if (!AREAS.includes(normalised as Area)) {
      throw new BadRequestException(
        `${metadata.data ?? 'area'} must be one of: ${AREAS.join(', ')}`,
      );
    }
    return normalised as Area;
  }
}
