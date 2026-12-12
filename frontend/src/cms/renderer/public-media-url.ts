export function publicMediaUrl(...values: unknown[]): string | undefined {
  for (const value of values) {
    const raw = typeof value === 'string'
      ? value
      : value && typeof value === 'object' && 'url' in value && typeof value.url === 'string'
        ? value.url
        : '';
    if (/^(https?:\/\/|\/api\/v1\/media\/)[^\s"'<>]+$/i.test(raw) && !raw.includes('..')) return raw;
  }
  return undefined;
}
