import { resolveMediaUrl } from '../api/cms-media-client';

export function publicMediaUrl(...values: unknown[]): string | undefined {
  for (const value of values) {
    const raw = typeof value === 'string'
      ? value
      : value && typeof value === 'object' && 'url' in value && typeof value.url === 'string'
        ? value.url
        : '';
    const absolute = /^https?:\/\/[^\s"'<>]+$/i.test(raw);
    const mediaPath = /^\/?api\/v1\/media\/[^\s"'<>]+$/i.test(raw);
    if ((absolute || mediaPath) && !raw.includes('..')) return resolveMediaUrl(raw);
  }
  return undefined;
}
