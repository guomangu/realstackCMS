/** Rate-limiter mémoire par clé (fenêtre glissante), pour endpoints d'auth/verif sensibles. */
export interface RateLimiter {
  check: (key: string) => { allowed: boolean; remaining: number }
}

export function createMemoryRateLimiter(opts: { windowMs: number; max: number }): RateLimiter {
  const hits = new Map<string, number[]>()
  return {
    check: (key) => {
      const now = Date.now()
      const windowStart = now - opts.windowMs
      const list = (hits.get(key) ?? []).filter((t) => t > windowStart)
      hits.set(key, list)
      if (list.length >= opts.max) return { allowed: false, remaining: 0 }
      list.push(now)
      return { allowed: true, remaining: opts.max - list.length }
    },
  }
}
