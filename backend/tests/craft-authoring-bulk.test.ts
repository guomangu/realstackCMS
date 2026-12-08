import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { createApp } from '../src/app.js'
import { resolveCmsShareSecret } from '../src/routes/cms-authoring-pro.js'

const secret = 'authoring-secret', site = { id: 's1', slug: 'craft' }
function setup() {
  const calls: string[] = [], notifications = { listForRecipient: async (s:string,h:string) => { calls.push(`list:${s}:${h}`); return [{ id: 'n1' }] }, markRead: async (_s: string, h: string, id?:string) => { calls.push(`read:${h}:${id}`); return 1 }, markAllRead: async (_s:string,h?:string) => { calls.push(`read-all:${h}`); return 3 } }
  const docs = { findOne: async (id: string) => ({ id, data: { title: 'Preview' } }), publish: async (id: string) => { calls.push(`publish:${id}`); return { id } }, unpublish: async (id: string) => { calls.push(`unpublish:${id}`); return { id } } }
  const app = createApp({ authorizer: { authorize: async () => ({ type:'user', id:'editor', scopes:['*'] }) } as any, documents: { sites: { findBySlug: async () => site }, service: { documents: () => docs }, notifications } as any })
  return { app, calls }
}
const send = (app: ReturnType<typeof setup>['app'], path: string, body?: unknown) => app.request(path, { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })

test('share secret uses a domain-separated auth-secret fallback', () => {
  assert.equal(resolveCmsShareSecret(undefined, 'auth-secret'), createHmac('sha256', 'auth-secret').update('realstackcms:cms-share-token:v1').digest('hex'))
  assert.equal(resolveCmsShareSecret('custom', 'auth-secret'), 'custom'); assert.equal(resolveCmsShareSecret(undefined), '')
})

test('share tokens preview scoped documents and expire', async () => {
  process.env.CMS_SHARE_TOKEN_SECRET = secret
  const { app } = setup(), created = await send(app, '/api/v1/cms/craft/article/documents/doc-1/share-token', {})
  const { token } = await created.json() as { token: string }
  const preview = await app.request(`/api/v1/render/craft/preview/${token}`)
  assert.equal(preview.status, 200); assert.equal(preview.headers.get('x-robots-tag'), 'noindex, nofollow')
  const payload = JSON.stringify({ siteId: 's1', entityUid: 'article', id: 'doc-1', exp: Date.now() - 1 })
  const expired = `${Buffer.from(payload).toString('base64url')}.${createHmac('sha256', secret).update(payload).digest('base64url')}`
  const again = setup().app
  assert.notEqual((await again.request(`/api/v1/render/craft/preview/${expired}`)).status, 200)
  delete process.env.CMS_SHARE_TOKEN_SECRET
})

test('bulk publish, unpublish, export CSV and notifications read-all', async () => {
  process.env.CMS_SHARE_TOKEN_SECRET = secret
  const { app, calls } = setup()
  await send(app, '/api/v1/cms/craft/article/bulk', { action: 'publish', ids: ['a'] })
  await send(app, '/api/v1/cms/craft/article/bulk', { action: 'unpublish', ids: ['b'] })
  const csv = await send(app, '/api/v1/cms/craft/article/bulk', { action: 'exportCsv', ids: ['c'] })
  assert.match(csv.headers.get('content-type') ?? '', /text\/csv/)
  assert.equal((await send(app, '/api/v1/admin/sites/craft/notifications/read-all', {})).status, 200)
  assert.deepEqual(calls, ['publish:a', 'unpublish:b', 'read-all:editor'])
  delete process.env.CMS_SHARE_TOKEN_SECRET
})

test('admin notification inbox is site-scoped to its authenticated actor', async () => {
  const { app, calls } = setup()
  const inbox = await app.request('/api/v1/admin/sites/craft/notifications')
  assert.equal(inbox.status, 200); assert.deepEqual(await inbox.json(), { items: [{ id:'n1' }] })
  const read = await app.request('/api/v1/admin/sites/craft/notifications/n1', { method:'PATCH' })
  assert.deepEqual(await read.json(), { updated:1 })
  assert.deepEqual(calls, ['list:s1:editor','read:editor:n1'])
})
