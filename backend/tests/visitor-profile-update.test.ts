import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEndUsersRouter } from '../src/routes/cms-end-users.js'
import { signEndUserJwt } from '../src/cms/auth/end-user-jwt.js'

const secret = 'test-secret'
function setup() {
  const calls: any[] = [], row: any = { id: 'u1', email: 'visitor@example.test', username: 'Old name', roleSlug: 'authenticated', passwordHash: 'private' }
  const router = createEndUsersRouter({ secret, sites: { findBySlug: async (slug: string) => ({ id: slug === 'other' ? 'site-b' : 'site-a', slug }) } as any, hasher: {} as any, users: { listUsers: async () => [row], updateUser: async (...args: any[]) => { calls.push(args); Object.assign(row, args[2]); return row } } as any })
  router.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? ((error as any).issues ? 400 : 500)))
  return { router, calls, row, jwt: (siteId = 'site-a') => signEndUserJwt({ sub: 'u1', siteId, exp: Date.now() + 60_000 }, secret) }
}
test('profile PATCH requires a same-site JWT and safely updates username', async () => {
  const { router, calls, jwt } = setup(), path = '/api/v1/public/demo/auth/me'
  const request = (token?: string) => router.request(path, { method: 'PATCH', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ username: 'New Name' }) })
  assert.equal((await request()).status, 401)
  assert.equal((await request(jwt('site-b'))).status, 401)
  const response = await request(jwt())
  const body = await response.json() as any
  assert.equal(response.status, 200); assert.equal(body.user.username, 'New Name'); assert.equal(body.user.roleSlug, 'authenticated')
  assert.equal('passwordHash' in body.user, false); assert.deepEqual(calls[0], ['site-a', 'u1', { username: 'New Name' }])
})

test('profile PATCH rejects privileged fields and invalid usernames', async () => {
  const { router, jwt } = setup(), path = '/api/v1/public/demo/auth/me'
  for (const body of [
    { roleSlug: 'admin' },
    { email: 'attacker@example.test' },
    { blocked: false },
    { confirmed: true },
    { username: 'bad/@name' },
  ])
    assert.equal((await router.request(path, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `Bearer ${jwt()}` }, body: JSON.stringify(body) })).status, 400)
})
