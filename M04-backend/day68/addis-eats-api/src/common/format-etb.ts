/** Formatting happens once, at the edge. Storage and DTOs stay in santim. */
export function formatEtb(santim: number): string {
  return `${(santim / 100).toFixed(2)} ETB`;
}
