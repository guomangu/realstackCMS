import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hashPasswordFields } from '../src/cms/documents/document-password.js'
import type { EntityTypeDef } from '../src/cms/registry/registry.types.js'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createTestHasher } from '../src/cms/auth/password-hasher.js'
import type { EndUserStore, EndUser, EndUserRole } from '../src/cms/auth/end-user-store.js'
import { randomUUID } from 'node:crypto'
import type { RoleStore, CmsRole } from '../src/cms/auth/role-store.js'
import { createEmailService } from '../src/cms/email/email-service.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'

describe('Strapi auth and transfer primitives', () => {
  it('hashes password fields with salted scrypt and is idempotent', () => {
    const entity = { fields: [{ name: 'password', fieldType: 'password' }] } as EntityTypeDef
    const first = hashPasswordFields(entity, { password: 'secret' }).password as string
    const second = hashPasswordFields(entity, { password: first }).password
    assert.match(first, /^scrypt\$[a-f0-9]+\$[a-f0-9]+$/)
    assert.equal(second, first)
    assert.notEqual(hashPasswordFields(entity, { password: 'secret' }).password, first)
  })
  it('registers, signs in, and verifies a site-scoped HMAC end-user token', async () => {
    const sites = createMemoryStores().sites, users: EndUser[] = [], roles: EndUserRole[] = []
    await sites.create({ slug: 'public-auth', name: 'Public', status: 'published' })
    const store: EndUserStore = {
      listRoles: async (siteId) => roles.filter((r) => r.siteId === siteId), createRole: async (siteId, input) => { const r = { ...input, siteId, id: randomUUID(), description: input.description ?? '', permissions: input.permissions ?? [], isSystem: input.isSystem ?? false }; roles.push(r); return r }, updateRole: async () => null, deleteRole: async () => true,
      listUsers: async (siteId) => users.filter((u) => u.siteId === siteId), findById: async (siteId, id) => users.find((u) => u.siteId === siteId && u.id === id) ?? null, findPasswordHashById: async (siteId, id) => (users.find((u) => u.siteId === siteId && u.id === id) as EndUser & { passwordHash: string } | undefined)?.passwordHash ?? null, findByEmail: async (siteId, email) => { const u = users.find((x) => x.siteId === siteId && x.email === email); return u ? { ...u, passwordHash: (u as EndUser & { passwordHash: string }).passwordHash } : null },
      createUser: async (siteId, input) => { const u = { id: randomUUID(), siteId, email: input.email, username: input.username ?? null, roleSlug: input.roleSlug ?? 'authenticated', confirmed: true, blocked: false, createdAt: new Date(), passwordHash: input.passwordHash }; users.push(u); return u }, updateUser: async () => null, deleteUser: async () => true,
    }
    const app = createApp({ endUsers: { sites, users: store, hasher: createTestHasher(), secret: 'test-secret' } })
    const registered = await app.request('/api/v1/public/public-auth/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'u@example.com', password: 'password123' }) })
    assert.equal(registered.status, 201)
    const { jwt } = await registered.json() as { jwt: string }
    assert.equal((await app.request('/api/v1/public/public-auth/auth/me', { headers: { authorization: `Bearer ${jwt}` } })).status, 200)
  })
  it('protects system roles from deletion through the admin REST route', async () => {
    const role: CmsRole = { id: randomUUID(), slug: 'admin', name: 'Admin', permissions: ['*'], isSystem: true }
    const store: RoleStore = { list: async () => [role], create: async () => role, update: async () => role, delete: async () => true }
    const res = await createApp({ roles: store }).request(`/api/v1/admin/roles/${role.id}`, { method: 'DELETE' })
    assert.equal(res.status, 409)
  })
  it('serves email config and test-send routes', async () => {
    const app = createApp({ email: createEmailService({ EMAIL_PROVIDER: 'console' }) })
    assert.equal((await app.request('/api/v1/admin/email/config')).status, 200)
    const sent = await app.request('/api/v1/admin/email/test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: 'test@example.com' }) })
    assert.equal(sent.status, 200)
  })
  it('updates token kind, scope, description, and limits through the admin route', async () => {
    const app = createApp({ tokens: { tokens: createMemoryAiStores().tokens } })
    const created = await app.request('/api/v1/admin/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'transfer', kind: 'transfer', description: 'Bundle access', scopes: ['site:read'] }) })
    const token = await created.json() as { id: string }
    const updated = await app.request(`/api/v1/admin/tokens/${token.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'admin', description: 'Updated', rateLimitRpm: 10 }) })
    assert.equal(updated.status, 200)
    const list = await app.request('/api/v1/admin/tokens')
    assert.equal(((await list.json() as { items: Array<{ kind: string; description: string }> }).items[0]).kind, 'admin')
  })
})
