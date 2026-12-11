import { storageGet, storageGetAllKeys, storageRemove, storageSet } from './storage-adapter';

/** Couche 2 : cache local persistant (cl\u00e9s cms:cache:*, jamais de secrets). */
const PREFIX = 'cms:cache:';
const memoryLayer = new Map<string, { value: unknown; expiresAt: number }>();

export async function cacheGet<T>(key: string, persist = true): Promise<T | null> {
  const mem = memoryLayer.get(key);
  if (mem && mem.expiresAt > Date.now()) return mem.value as T;
  if (!persist) return null;
  const raw = await storageGet(PREFIX + key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { value: T; expiresAt: number };
    if (parsed.expiresAt > Date.now()) {
      memoryLayer.set(key, parsed);
      return parsed.value;
    }
    await storageRemove(PREFIX + key);
  } catch {
    await storageRemove(PREFIX + key).catch(() => {});
  }
  return null;
}

export async function cacheSet<T>(key: string, value: T, ttlSec = 300, persist = true): Promise<void> {
  const entry = { value, expiresAt: Date.now() + ttlSec * 1000 };
  memoryLayer.set(key, entry);
  if (!persist) return;
  await storageSet(PREFIX + key, JSON.stringify(entry)).catch(() => {});
}

export async function cacheInvalidate(match: string): Promise<void> {
  for (const key of [...memoryLayer.keys()]) {
    if (key.includes(match)) memoryLayer.delete(key);
  }
  const keys = await storageGetAllKeys();
  const matchingKeys = keys.filter(
    (key) => key.startsWith(PREFIX) && key.slice(PREFIX.length).includes(match),
  );
  await Promise.all(matchingKeys.map(storageRemove));
}

/** Cl\u00e9 d\u00e9terministe pour une requ\u00eate CMS. */
export function cacheKey(...parts: unknown[]): string {
  return JSON.stringify(parts);
}
