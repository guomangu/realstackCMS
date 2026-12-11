import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { RawPlaceSchema } from '../src/adapters/example.adapter.js'
import { redisConnection } from '../src/config/redis.js'
import { AdapterError, requireBaseUrl } from '../src/core/base-adapter.js'

describe('adapter validation & redis config', () => {
  it('validates base URLs and RawPlaceSchema bounds', () => {
    delete process.env.TEST_ADAPTER_URL
    assert.throws(
      () => requireBaseUrl('TEST_ADAPTER_URL'),
      (err: unknown) => err instanceof AdapterError && err.code === 'MISSING_CONFIG' && !err.retryable
    )
    process.env.TEST_ADAPTER_URL = 'not-a-url'
    assert.throws(
      () => requireBaseUrl('TEST_ADAPTER_URL'),
      (err: unknown) => err instanceof AdapterError && err.code === 'INVALID_CONFIG'
    )
    process.env.TEST_ADAPTER_URL = 'https://api.example.test/'
    assert.equal(requireBaseUrl('TEST_ADAPTER_URL'), 'https://api.example.test')

    assert.throws(() => RawPlaceSchema.parse({ id: '1', label: 'X', latitude: 95, longitude: 2 }))
    const parsed = RawPlaceSchema.parse({ id: '1', label: 'Gare', latitude: 48.8, longitude: 2.3 })
    assert.deepEqual(parsed.photos, [])

    process.env.REDIS_URL = 'redis://redis:6379'
    assert.deepEqual(redisConnection(), { host: 'redis', port: 6379 })
  })
})
