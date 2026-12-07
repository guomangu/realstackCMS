import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createApp } from '../src/app.js'

it('allows the local static Studio origin in development without widening production CORS', async () => {
  const previous = process.env.NODE_ENV
  try {
    process.env.NODE_ENV = 'development'
    const development = createApp({ corsOrigins: ['https://app.example'] })
    const allowed = await development.request('/', { headers: { origin: 'http://localhost:8083' } })
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:8083')

    process.env.NODE_ENV = 'production'
    const production = createApp({ corsOrigins: ['https://app.example'] })
    const denied = await production.request('/', { headers: { origin: 'http://localhost:8083' } })
    assert.equal(denied.headers.get('access-control-allow-origin'), null)
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previous
  }
})
