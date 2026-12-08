import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerErrorHandlers } from '../src/lib/errors.js'
import { createVisualFlowsRouter } from '../src/routes/cms-visual-flows-routes.js'
import { createApiKeysRouter } from '../src/routes/cms-apikeys-routes.js'
import { createDlqRouter } from '../src/routes/cms-admin-dlq.js'
import { createApp } from '../src/app.js'

const sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) } as never
const json = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

test('flow dry-run simulates side effects without recording a run', async () => {
  const flow = { id: 'f1', siteId: 'sitegu', nodes: [{ id: 'external', type: 'http_request', url: 'https://example.com' }] }, store = { getFlow: async () => flow, recordRun: async () => { throw Error('should not persist') } }
  const app = new Hono(); app.route('/', createVisualFlowsRouter({ sites, store: store as never })); registerErrorHandlers(app)
  const response = await app.request('/api/v1/admin/sites/sitegu/flows/f1/dry-run', json({ context: { value: 1 } }))
  const result = await response.json() as { dryRun: boolean; result: { trace: { status: string }[] } }
  assert.equal(response.status, 200); assert.equal(result.dryRun, true); assert.equal(result.result.trace[0].status, 'skipped')
})

test('API key usage and quota routes return per-key contracts', async () => {
  const key = { id: 'k1', name: 'key', scopes: [], quotaPerMinute: null as number | null }
  const store = { listKeys: async () => [key], getUsageSummary: async () => ({ requests: 4 }), updateQuota: async (_s: string, _k: string, value: number | null) => (key.quotaPerMinute = value, key) }
  const app = new Hono(); app.route('/', createApiKeysRouter({ sites, store: store as never })); registerErrorHandlers(app)
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/api-keys/k1/usage')).status, 200)
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/api-keys/k1/quota', { ...json({ quota: 100 }), method: 'PATCH' })).status, 200)
  assert.equal(key.quotaPerMinute, 100)
  assert.equal(((await (await app.request('/api/v1/admin/sites/sitegu/api-keys/k1/usage')).json()) as { quota: number }).quota, 100)
})

test('production API-key middleware enforces configured per-key quota', async () => {
  const store = { verifyKey: async (secret: string) => secret === 'rsk_key' ? { id: 'k1', siteId: 'sitegu', quotaPerMinute: 1 } : null, recordUsage: async () => {} }
  const app = createApp({ apiKeys: store as never, corsOrigins: ['http://localhost:8084'] })
  const headers = { authorization: 'Bearer rsk_key', origin: 'http://localhost:8084' }
  assert.equal((await app.request('/', { headers })).status, 200)
  const limited = await app.request('/', { headers })
  assert.equal(limited.status, 429)
  assert.equal(limited.headers.get('access-control-allow-origin'), 'http://localhost:8084')
  assert.equal((await limited.json() as { error: string }).error, 'API_KEY_QUOTA_EXCEEDED')
})

test('webhook DLQ replay alias enqueues and marks the scoped entry', async () => {
  let replayed = false, enqueued = false
  const entry = { id: 'd1', siteId: 'sitegu', kind: 'webhook', refId: 'w1', payload: { event: {} } }
  const dlq = { get: async () => entry, markReplayed: async () => { replayed = true }, listBySite: async () => [], remove: async () => true }
  const app = new Hono(); app.route('/', createDlqRouter({ sites, dlq: dlq as never, enqueue: async () => { enqueued = true } })); registerErrorHandlers(app)
  const response = await app.request('/api/v1/admin/sites/sitegu/webhooks/dlq/d1/replay', { method: 'POST' })
  assert.equal(response.status, 200); assert.ok(replayed && enqueued)
})
