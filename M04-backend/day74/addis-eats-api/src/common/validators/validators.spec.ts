import { TELEBIRR, TELEBIRR_MESSAGE } from './is-telebirr-number.validator.js';
import { IsSantimConstraint } from './is-santim.constraint.js';

describe('Day 58 validators', () => {
  it('accepts only the two TeleBirr shapes', () => {
    expect(TELEBIRR.test('0912345678')).toBe(true);
    expect(TELEBIRR.test('+251912345678')).toBe(true);
    expect(TELEBIRR.test('251912345678')).toBe(false);
    expect(TELEBIRR.test('0812345678')).toBe(false);
    expect(TELEBIRR.test('09123456789')).toBe(false);
    expect(TELEBIRR_MESSAGE).toContain('09xxxxxxxx');
  });

  it('accepts whole positive santim up to the ceiling only', () => {
    const constraint = new IsSantimConstraint();
    expect(constraint.validate(24000)).toBe(true);
    expect(constraint.validate(240.5)).toBe(false);
    expect(constraint.validate(0)).toBe(false);
    expect(constraint.validate(-100)).toBe(false);
    expect(constraint.validate(10_000_001)).toBe(false);
    expect(
      constraint.defaultMessage({ property: 'totalSantim' } as never),
    ).toContain('whole number of santim');
  });
});
