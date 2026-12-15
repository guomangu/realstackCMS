import assert from 'node:assert/strict'
import test from 'node:test'
import { bootstrap, code, fixture, post, production, register } from './auth-security-p71.support.js'

test('production bootstrap fails closed and concurrent registration creates one admin', async () => production(async () => {
  const { app, users } = fixture()
  const status = await app.request('/api/v1/auth/status')
  assert.equal((await status.json() as { bootstrapTokenRequired: boolean }).bootstrapTokenRequired, true)
  for (const token of ['', 'incorrect']) {
    const response = await post(app, '/api/v1/auth/register', register('first@acme.io', { bootstrapToken: token }))
    assert.equal(response.status, 403); assert.equal(await code(response), 'BOOTSTRAP_TOKEN_INVALID')
  }
  const results = await Promise.all(['one', 'two'].map(name =>
    post(app, '/api/v1/auth/register', register(`${name}@acme.io`, { bootstrapToken: bootstrap }))))
  assert.deepEqual(results.map(r => r.status).sort(), [201, 403])
  assert.equal(await users.countUsers(), 1)
  assert.equal((await users.listUsers())[0].roleSlug, 'admin')
  const again = await post(app, '/api/v1/auth/register', register('three@acme.io', { bootstrapToken: bootstrap }))
  assert.equal(again.status, 403); assert.equal(await code(again), 'INVITATION_REQUIRED')
}))

test('invitation binds email and can be consumed only once', async () => production(async () => {
  const { app, users, sent } = fixture()
  await post(app, '/api/v1/auth/register', register('admin@acme.io', { bootstrapToken: bootstrap }))
  const invitation = await post(app, '/api/v1/admin/invitations', { email: 'editor@acme.io', roleSlug: 'editor' })
  assert.equal(invitation.status, 201)
  const { token } = await invitation.json() as { token: string }
  assert.equal(sent[0]?.to, 'editor@acme.io')
  const link = new URL(sent[0].text.split(' ').at(-1)!)
  assert.ok(link.origin === 'https://admin.acme.io' && link.pathname === '/accept-invitation' && !link.search)
  assert.ok(new URLSearchParams(link.hash.slice(1)).get('token') === token)
  const wrong = await post(app, '/api/v1/auth/register', register('other@acme.io', { invitationToken: token }))
  assert.equal(wrong.status, 400); assert.equal(await code(wrong), 'INVITATION_INVALID')
  assert.equal(await users.findUserByEmail('other@acme.io'), null)
  const results = await Promise.all([1, 2].map(() => post(app, '/api/v1/auth/register', register('editor@acme.io', { invitationToken: token }))))
  assert.deepEqual(results.map(r => r.status).sort(), [201, 400])
  const rejected = results.find(r => r.status === 400)!
  assert.equal(await code(rejected), 'INVITATION_INVALID')
  assert.equal((await users.findUserByEmail('editor@acme.io'))?.roleSlug, 'editor')
  assert.equal(await users.countUsers(), 2)
}))

test('production rejects bootstrap when the configured token is absent or weak', async () => production(async () => {
  for (const configured of ['', 'short']) {
    const { app, users } = fixture(100, configured)
    const result = await post(app, '/api/v1/auth/register', register('admin@acme.io', { bootstrapToken: configured }))
    assert.equal(result.status, 403); assert.equal(await code(result), 'BOOTSTRAP_TOKEN_INVALID')
    assert.equal(await users.countUsers(), 0)
  }
}))

test('production refuses OIDC login and callback without contacting a provider', async () => production(async () => {
  const { app } = fixture()
  for (const path of ['login', 'callback']) {
    const result = await app.request('/api/v1/auth/oidc/' + path)
    assert.equal(result.status, 501); assert.equal(await code(result), 'OIDC_DISABLED')
  }
}))
