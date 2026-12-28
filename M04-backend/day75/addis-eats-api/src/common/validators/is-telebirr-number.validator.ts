import { registerDecorator, type ValidationOptions } from 'class-validator';

export const TELEBIRR = /^(?:\+251|0)9\d{8}$/;

export const TELEBIRR_MESSAGE =
  'phone must be a TeleBirr number: 09xxxxxxxx or +2519xxxxxxxx';

export function IsTeleBirrNumber(options?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isTeleBirrNumber',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && TELEBIRR.test(value),
        defaultMessage: () => TELEBIRR_MESSAGE,
      },
    });
  };
}
