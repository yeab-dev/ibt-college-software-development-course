import { randomUUID } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { UnprocessableEntityException } from '@nestjs/common';

export const STORAGE = Symbol('STORAGE');

export interface StoredImage {
  key: string;
  thumbKey: string;
  url: string;
  thumbUrl: string;
}

export interface StorageService {
  saveImage(folder: string, bytes: Buffer): Promise<StoredImage>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

/** Magic numbers, not the client-supplied mimetype or file name. */
export function assertImage(bytes: Buffer): void {
  const jpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = bytes.length > 12 && bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP';
  if (!jpeg && !png && !webp) {
    throw new UnprocessableEntityException('File is not a supported image');
  }
}

export class LocalStorageService implements StorageService {
  private readonly root = resolve(process.cwd(), 'uploads');

  private pathFor(key: string): string {
    const full = resolve(this.root, key);
    if (full !== this.root && !full.startsWith(this.root + sep)) {
      throw new Error('path escape refused');
    }
    return full;
  }

  async saveImage(folder: string, bytes: Buffer): Promise<StoredImage> {
    assertImage(bytes);
    // Lazy import keeps startup fast when no image is ever uploaded.
    const sharp = (await import('sharp')).default;
    const id = randomUUID();
    const key = `${folder}/${id}.webp`;
    const thumbKey = `${folder}/${id}-thumb.webp`;
    const full = this.pathFor(key);
    const thumbFull = this.pathFor(thumbKey);
    await mkdir(dirname(full), { recursive: true });
    await sharp(bytes).rotate().resize(1200, 800, { fit: 'inside' }).webp().toFile(full);
    await sharp(bytes).rotate().resize(320, 240, { fit: 'cover' }).webp().toFile(thumbFull);
    return { key, thumbKey, url: `/uploads/${key}`, thumbUrl: `/uploads/${thumbKey}` };
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }

  async list(prefix: string): Promise<string[]> {
    const start = this.pathFor(prefix);
    const keys: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) await walk(full);
        else keys.push(full.slice(this.root.length + 1).split(sep).join('/'));
      }
    };
    await walk(start);
    return keys;
  }
}
