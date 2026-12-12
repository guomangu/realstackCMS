import { test } from 'node:test'
import assert from 'node:assert/strict'
import { signEndUserJwt } from '../src/cms/auth/end-user-jwt.js'
import { createEndUsersRouter } from '../src/routes/cms-end-users.js'
import { createCmsDocStatsRouter } from '../src/routes/cms-doc-stats.js'

const onError = (error: any, c: any) => c.json({ error: error.message }, error.status ?? (error.issues ? 400 : 500))
test('doc stats count published rich text and comments while hiding drafts', async () => {
  const articleFields = ['title', 'body', 'likes'].map((name) => ({ name })), commentFields = ['postSlug', 'postId'].map((name) => ({ name }))
  const docs: Record<string, any[]> = { article: [{ id: 'a', slug: 'intro', status: 'published', data: { title: 'Intro', likes: 4, body: { type: 'doc', nodes: [{ type: 'paragraph', children: [{ text: 'one two three' }] }] } } }, { id: 'd', slug: 'draft', status: 'draft', data: { body: 'secret' } }], comment: [{ id: 'c', slug: 'c1', status: 'published', data: { postSlug: 'intro' } }, { id: 'cd', status: 'draft', data: { postSlug: 'intro' } }] }
  const router = createCmsDocStatsRouter({ sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'article', fields: articleFields }, { uid: 'comment', fields: commentFields }] }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: docs[uid] }) }) } } as any)
  router.onError(onError)
  const response = await router.request('/api/v1/render/demo/doc-stats/article/intro'), body = await response.json() as any
  assert.equal(body.wordCount, 3); assert.equal(body.readingMinutes, 1); assert.equal(body.likes, 4); assert.equal(body.commentsCount, 1)
  assert.equal((await router.request('/api/v1/render/demo/doc-stats/article/draft')).status, 404)
  assert.equal((await router.request('/api/v1/render/missing/doc-stats/article/intro')).status, 404)
})

test('visitor password can be changed and verified by login; wrong current password is rejected', async () => {
  const secret = 'secret', row: any = { id: 'u1', siteId: 's1', email: 'u@example.test', username: 'User', roleSlug: 'authenticated', confirmed: true, blocked: false, passwordHash: 'hash:old-password' }
  const users: any = { listUsers: async (siteId: string) => siteId === row.siteId ? [row] : [], findById: async (_site: string, id: string) => { if (id !== row.id) return null; const { passwordHash: _, ...safe } = row; return safe }, findPasswordHashById: async (_site: string, id: string) => id === row.id ? row.passwordHash : null, findByEmail: async (_site: string, email: string) => email === row.email ? row : null, updateUser: async (_site: string, id: string, patch: any) => id === row.id ? Object.assign(row, patch) : null }
  const hasher: any = { hash: async (password: string) => `hash:${password}`, verify: async (hash: string, password: string) => hash === `hash:${password}` }
  const router = createEndUsersRouter({ secret, sites: { findBySlug: async () => ({ id: 's1', slug: 'demo' }) } as any, users, hasher }); router.onError(onError)
  const token = signEndUserJwt({ sub: 'u1', siteId: 's1', exp: Date.now() + 60_000 }, secret), path = '/api/v1/public/demo/auth/password', headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }
  const request = (currentPassword: string) => router.request(path, { method: 'POST', headers, body: JSON.stringify({ currentPassword, newPassword: 'new-password' }) })
  assert.equal((await request('wrong')).status, 401); assert.equal((await request('old-password')).status, 200)
  assert.equal((await (await router.request('/api/v1/public/demo/auth/login', { method: 'POST', headers, body: JSON.stringify({ email: row.email, password: 'new-password' }) })).json() as any).user.id, 'u1')
})
