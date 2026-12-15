import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { createApp } from '../src/app.js'
import { createDrizzleUserStore } from '../src/cms/auth/user-store.drizzle.js'
import { createDrizzleMemberStore } from '../src/cms/auth/member-store.drizzle.js'
import { createTestHasher } from '../src/cms/auth/password-hasher.js'
import { hashToken } from '../src/cms/auth/session-service.js'
import { closeDb, getSql } from '../src/db/client.js'
import { runMigrations } from '../src/db/migrate.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { bootstrap, code, post, production, register } from './auth-security-p71.support.js'

const url = process.env.DATABASE_URL
const enabled = process.env.P71_ISOLATED_DATABASE === '1' && url === 'postgres://postgres:postgres_password@127.0.0.1:5433/universal_test'

test('isolated PostgreSQL serializes account lifecycle operations and returns safe profile DTOs', {
  skip: !enabled && 'dedicated P71 database and explicit opt-in required',
}, async () => production(async () => {
  const suffix = randomUUID(), a = `p71-a-${suffix}@acme.io`, b = `p71-b-${suffix}@acme.io`, invited = `p71-inv-${suffix}@acme.io`
  let clean = false
  try {
    await runMigrations()
    const users = { ...createDrizzleUserStore(), ...createDrizzleMemberStore() }, sql = getSql()
    assert.equal(await users.countUsers(), 0, 'bootstrap test requires an empty isolated database')
    clean = true
    const app = createApp({ auth: { users, sites: createMemoryStores().sites, hasher: createTestHasher(), bootstrapToken: bootstrap } })
    const responses = await Promise.all([a, b].map(email => post(app, '/api/v1/auth/register', register(email, { bootstrapToken: bootstrap }))))
    assert.deepEqual(responses.map(r => r.status).sort(), [201, 403])
    const created = await responses.find(r => r.status === 201)!.json() as { user: { id: string }; tokens: { accessToken: string; refreshToken: string } }
    const headers = { authorization: 'Bearer ' + created.tokens.accessToken, 'content-type': 'application/json' }
    const profile = await app.request('/api/v1/auth/me', { method: 'PATCH', headers, body: JSON.stringify({ displayName: 'Updated QA' }) })
    assert.equal(profile.status, 200)
    const dto = await profile.json() as { user: Record<string, unknown> }
    assert.equal(dto.user.displayName, 'Updated QA')
    assert.ok(!Object.keys(dto.user).some(key => /hash|password(?!$)|secret|token/i.test(key) && key !== 'hasPassword'))
    const invitation = await post(app, '/api/v1/admin/invitations', { email: invited, roleSlug: 'editor' })
    assert.equal(invitation.status, 201)
    const { token } = await invitation.json() as { token: string }
    const mismatch = await post(app, '/api/v1/auth/register', register(`other-${suffix}@acme.io`, { invitationToken: token }))
    assert.equal(mismatch.status, 400); assert.equal(await code(mismatch), 'INVITATION_INVALID')
    const claims = await Promise.all([1, 2].map(() => post(app, '/api/v1/auth/register', register(invited, { invitationToken: token }))))
    assert.deepEqual(claims.map(r => r.status).sort(), [201, 400])
    const reset = 'c'.repeat(64)
    await users.setPasswordReset(created.user.id, hashToken(reset), new Date(Date.now() + 60_000))
    const resets = await Promise.all([1, 2].map(() => post(app, '/api/v1/auth/reset-password', { token: reset, password: 'new-P71-password' })))
    assert.deepEqual(resets.map(r => r.status).sort(), [200, 400])
    assert.equal((await app.request('/api/v1/auth/me', { headers })).status, 401)
    const rows = await sql`SELECT count(*)::int AS n FROM cms_sessions WHERE user_id=${created.user.id} AND revoked_at IS NULL`
    assert.equal(rows[0]?.n, 0)
  } finally {
    if (clean) {
      const sql = getSql()
      await sql`DELETE FROM cms_sessions WHERE user_id IN (SELECT id FROM cms_users WHERE email IN (${a},${b},${invited}))`
      await sql`DELETE FROM cms_invitations WHERE email IN (${a},${b},${invited})`
      await sql`DELETE FROM cms_users WHERE email IN (${a},${b},${invited})`
    }
    await closeDb()
  }
}))
