import { BadRequestException, type ArgumentMetadata } from '@nestjs/common';
import { ParseAreaPipe } from './parse-area.pipe.js';

const metadata: ArgumentMetadata = {
  type: 'query',
  data: 'area',
  metatype: String,
};

describe('ParseAreaPipe', () => {
  const pipe = new ParseAreaPipe();

  it('normalises both lower and upper case', () => {
    expect(pipe.transform('bole', metadata)).toBe('Bole');
    expect(pipe.transform('BOLE', metadata)).toBe('Bole');
    expect(pipe.transform('megenagna', metadata)).toBe('Megenagna');
  });

  it('rejects an unknown area, naming the query parameter', () => {
    expect(() => pipe.transform('adama', metadata)).toThrow(BadRequestException);
    try {
      pipe.transform('adama', metadata);
    } catch (error) {
      expect((error as BadRequestException).message).toContain('area must be one of');
    }
  });

  it('rejects a missing value', () => {
    expect(() => pipe.transform('', metadata)).toThrow(BadRequestException);
  });
});
