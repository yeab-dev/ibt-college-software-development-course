import type { Response } from 'express';

export const API_BASE = '/api/v1';

/** The query conventions for this API: one key, comma-separated values. */
export function csv<T extends string = string>(value: unknown): T[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const raw = Array.isArray(value) ? value : [value];
  const values = raw
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter(Boolean);
  return values.length ? (values as T[]) : undefined;
}

export type SortKey<S extends string> = S | `-${S}`;

export function sortDirection<S extends string>(
  sort: SortKey<S> | undefined,
): { key: S; direction: 1 | -1 } {
  const value = String(sort ?? '');
  return value.startsWith('-')
    ? { key: value.slice(1) as S, direction: -1 }
    : { key: value as S, direction: 1 };
}

/** Creates always answer with the address of the new member. */
export function setLocation(
  res: Response,
  resource: string,
  id: number | string,
): void {
  res.setHeader('Location', `${API_BASE}/${resource}/${id}`);
}

/** ?fields= support: return only the requested, allow-listed keys. */
export function pickFields<T extends object, K extends keyof T & string>(
  row: T,
  fields: readonly K[] | undefined,
): Pick<T, K> | T {
  if (!fields?.length) return row;
  const picked = {} as Pick<T, K>;
  for (const field of fields) {
    if (field in row) picked[field] = row[field];
  }
  return picked;
}
