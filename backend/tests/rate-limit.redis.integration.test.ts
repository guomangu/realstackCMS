import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { Redis } from 'ioredis'
import { it } from 'node:test'
import { createRedisRateLimiter } from '../src/lib/rate-limit.js'

it('Redis sliding window preserves remaining and retryAfterSec', { skip: !process.env.REDIS_URL && 'Set REDIS_URL to an isolated test Redis.' }, async () => {
  const client = new Redis(process.env.REDIS_URL!)
  const key = `p35:${randomUUID()}`
  const limiter = createRedisRateLimiter({ windowMs: 1000, max: 1 }, { eval: (script, count, ...args) => client.eval(script, count, ...args.map(String)) })
  try {
    assert.deepEqual(await limiter.check(key), { allowed: true, remaining: 0, retryAfterSec: 0 })
    const blocked = await limiter.check(key)
    assert.equal(blocked.allowed, false)
    assert.equal(blocked.remaining, 0)
    assert.ok(blocked.retryAfterSec >= 1)
    await sleep(1100)
    assert.equal((await limiter.check(key)).allowed, true)
  } finally {
    await client.del(`ratelimit:${key}`)
    await client.quit()
  }
})
