import assert from 'node:assert/strict'
import test from 'node:test'
import { selectPublicRateLimitOptions } from '../src/routes/cms-public-rate-limit.js'

test('public rate limit profile is higher only in the exact test environment', () => {
  const defaultOptions = { limit: 120, windowMs: 60_000 }
  for (const NODE_ENV of [undefined, 'development', 'production', 'staging', 'TEST']) {
    assert.deepEqual(selectPublicRateLimitOptions({ NODE_ENV }), defaultOptions)
  }
  assert.deepEqual(selectPublicRateLimitOptions({ NODE_ENV: 'test' }), {
    limit: 600,
    windowMs: 60_000,
  })
})
