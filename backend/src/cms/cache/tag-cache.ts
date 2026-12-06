import { createHash } from 'node:crypto'

/** Client Redis minimal (structural) pour \u00e9viter une d\u00e9pendance directe. */
export interface RedisLike {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string, ...args: unknown[]) => Promise<unknown>
  del: (...keys: string[]) => Promise<number>
  sadd: (key: string, ...members: string[]) => Promise<number>
  smembers: (key: string) => Promise<string[]>
}

export interface TagCache {
  get: <T>(key: string) => Promise<T | null>
  set: (key: string, value: unknown, opts: { ttlSec: number; tags: string[] }) => Promise<void>
  invalidateTags: (tags: string[]) => Promise<void>
}

/** Cl\u00e9 de cache d\u00e9terministe : cms:cache:<sha1>. */
export function hashKey(...parts: unknown[]): string {
  return `cms:cache:${createHash('sha1').update(JSON.stringify(parts)).digest('hex')}`
}

/** Cache en m\u00e9moire (tests / d\u00e9veloppement sans Redis). */
export function createMemoryTagCache(): TagCache {
  const values = new Map<string, string>()
  const tags = new Map<string, Set<string>>()
  return {
    get: async <T>(key: string) => {
      const raw = values.get(key)
      return raw ? (JSON.parse(raw) as T) : null
    },
    set: async (key, value, opts) => {
      values.set(key, JSON.stringify(value))
      for (const tag of opts.tags) {
        const set = tags.get(tag) ?? new Set<string>()
        set.add(key)
        tags.set(tag, set)
      }
    },
    invalidateTags: async (list) => {
      for (const tag of list) {
        for (const key of tags.get(tag) ?? []) values.delete(key)
        tags.delete(tag)
      }
    },
  }
}

/** Cache Redis par tags : sets `cms:tag:<tag>` pointant vers les cl\u00e9s \u00e0 invalider. */
export function createRedisTagCache(client: () => Promise<RedisLike>): TagCache {
  return {
    get: async <T>(key: string) => {
      const raw = await (await client()).get(key)
      return raw ? (JSON.parse(raw) as T) : null
    },
    set: async (key, value, opts) => {
      const redis = await client()
      await redis.set(key, JSON.stringify(value), 'EX', Math.max(opts.ttlSec, 1))
      for (const tag of opts.tags) await redis.sadd(`cms:tag:${tag}`, key)
    },
    invalidateTags: async (list) => {
      const redis = await client()
      for (const tag of list) {
        const keys = await redis.smembers(`cms:tag:${tag}`)
        if (keys.length > 0) await redis.del(...keys)
        await redis.del(`cms:tag:${tag}`)
      }
    },
  }
}

/** Fabrique : Redis si un client est fourni, sinon m\u00e9moire. */
export function createTagCache(deps: { client?: () => Promise<RedisLike> } = {}): TagCache {
  return deps.client ? createRedisTagCache(deps.client) : createMemoryTagCache()
}
