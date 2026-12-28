import { assertImage } from './storage.service.js';

describe('magic-byte image check', () => {
  it('accepts PNG and JPEG headers', () => {
    expect(() => assertImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]))).not.toThrow();
    expect(() => assertImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]))).not.toThrow();
  });

  it('refuses a disguised PHP file even when named .jpg', () => {
    expect(() => assertImage(Buffer.from('<?php system($_GET["c"]); ?>'))).toThrow();
  });
});
