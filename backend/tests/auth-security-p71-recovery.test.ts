import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { hashToken } from '../src/cms/auth/session-service.js'
import { bootstrap, code, fixture, password, post, production, register } from './auth-security-p71.support.js'

test('reset is generic, single use and revokes existing sessions under concurrent consumption', async () => production(async () => {
  const { app, users, sent } = fixture()
  const created = await post(app, '/api/v1/auth/register', register('admin@acme.io', { bootstrapToken: bootstrap }))
  assert.equal(created.status, 201)
  const { tokens } = await created.json() as { tokens: { accessToken: string } }
  const known = await post(app, '/api/v1/auth/forgot-password', { email: 'admin@acme.io' })
  const unknown = await post(app, '/api/v1/auth/forgot-password', { email: 'missing@acme.io' })
  assert.equal(known.status, 200); assert.equal(unknown.status, 200)
  assert.deepEqual(await known.json(), await unknown.json())
  for (let i = 0; i < 10 && !sent.length; i++) await setImmediate()
  assert.equal(sent.length, 1); assert.equal(sent[0].to, 'admin@acme.io')
  const link = new URL(sent[0].text.split(' ').at(-1)!)
  assert.ok(link.origin === 'https://admin.acme.io' && link.pathname === '/reset-password' && !link.search)
  const token = new URLSearchParams(link.hash.slice(1)).get('token') ?? ''
  assert.match(token, /^[a-f0-9]{64}$/)
  const attempts = await Promise.all([1, 2].map(() => post(app, '/api/v1/auth/reset-password', { token, password: 'new-P71-password' })))
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 400])
  assert.equal(await code(attempts.find(r => r.status === 400)!), 'RESET_TOKEN_INVALID')
  const old = await app.request('/api/v1/auth/me', { headers: { authorization: 'Bearer ' + tokens.accessToken } })
  assert.equal(old.status, 401)
  assert.ok(users.sessions.every(s => s.revokedAt !== null))
  assert.equal((await post(app, '/api/v1/auth/login', { email: 'admin@acme.io', password })).status, 401)
  assert.equal((await post(app, '/api/v1/auth/login', { email: 'admin@acme.io', password: 'new-P71-password' })).status, 200)
}))

test('expired reset does not change password or revoke sessions', async () => production(async () => {
  const { app, users } = fixture()
  await post(app, '/api/v1/auth/register', register('admin@acme.io', { bootstrapToken: bootstrap }))
  const user = (await users.findUserByEmail('admin@acme.io'))!, token = 'a'.repeat(64)
  await users.setPasswordReset(user.id, hashToken(token), new Date(Date.now() - 1000))
  const response = await post(app, '/api/v1/auth/reset-password', { token, password: 'new-P71-password' })
  assert.equal(response.status, 400); assert.equal(await code(response), 'RESET_TOKEN_INVALID')
  assert.ok(users.sessions.every(s => s.revokedAt === null))
  assert.equal((await post(app, '/api/v1/auth/login', { email: user.email, password })).status, 200)
}))

test('recovery rate limits requests and returns a stable error', async () => production(async () => {
  const { app } = fixture(2)
  const path = '/api/v1/auth/forgot-password'
  const request = (ip: string, email: string) => app.request(path, { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ email }) })
  assert.equal((await request('198.51.100.1', 'missing@acme.io')).status, 200)
  assert.equal((await request('198.51.100.2', 'MISSING@acme.io')).status, 200)
  const limited = await request('198.51.100.3', 'missing@acme.io')
  assert.equal(limited.status, 429); assert.equal(await code(limited), 'RATE_LIMITED')
}))
