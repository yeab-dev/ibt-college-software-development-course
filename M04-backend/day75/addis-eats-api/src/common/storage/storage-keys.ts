export function keyFromUrl(url: string): string {
  const marker = '/uploads/';
  const index = url.lastIndexOf(marker);
  return index >= 0 ? url.slice(index + marker.length) : url.replace(/^\/+/, '');
}
