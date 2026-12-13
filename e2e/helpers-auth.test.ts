import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createFirstUserRegistrar, FIRST_E2E_USER } from './helpers-auth.js'

const response = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

test('caches the successful default admin registration without retaining tokens', async () => {
  let calls = 0
  let credentials = ''
  const register = createFirstUserRegistrar('http://e2e.test/', async (_url, init) => { calls++; credentials = String(init?.body); return response(201, { tokens: { accessToken: 'secret', refreshToken: 'secret' } }) })
  assert.deepEqual(await register(), { status: 201 })
  assert.deepEqual(await register(), { status: 201 })
  assert.equal(calls, 1)
  assert.deepEqual(JSON.parse(credentials), { email: FIRST_E2E_USER.email, password: FIRST_E2E_USER.password, displayName: 'E2E' })
})

test('caches the expected existing-admin invitation response', async () => {
  let calls = 0
  const register = createFirstUserRegistrar('http://e2e.test', async () => { calls++; return response(403, { error: { code: 'INVITATION_REQUIRED', message: 'Invitation required' } }) })
  assert.deepEqual(await register(), { status: 403, code: 'INVITATION_REQUIRED', message: 'Invitation required' })
  await register()
  assert.equal(calls, 1)
})

test('exposes and retries a rate-limited registration instead of caching it', async () => {
  let calls = 0
  const register = createFirstUserRegistrar('http://e2e.test', async () => { calls++; return response(429, { error: { code: 'RATE_LIMITED' } }) })
  assert.deepEqual(await register(), { status: 429, code: 'RATE_LIMITED' })
  await register()
  assert.equal(calls, 2)
})
