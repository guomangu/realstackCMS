import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDlqStore } from './helpers/memory-dlq-store.js'
import { createMemoryWebhookStore } from './helpers/memory-webhook-store.js'
import { createScopedTokenAuth } from './cms-tenant-scope.support.js'

describe('P65 — isolation tenant de la DLQ', () => {
  it('refuse le replay et la purge de B via A sans enqueue ni markReplayed', async () => {
    const stores = createMemoryStores(), dlq = createMemoryDlqStore(), scoped = createScopedTokenAuth(['site:read', 'site:write']), marked: string[] = []
    const markReplayed = dlq.markReplayed.bind(dlq); dlq.markReplayed = async (id) => { marked.push(id); await markReplayed(id) }
    const siteA = await stores.sites.create({ slug: 'dlq-a', name: 'A' }), siteB = await stores.sites.create({ slug: 'dlq-b', name: 'B' })
    scoped.setSites(stores.sites); scoped.allowedSiteIds.push(siteA.id)
    const enqueued: unknown[] = [], app = createApp({ adminWebhooks: { sites: stores.sites, webhooks: createMemoryWebhookStore(), dlq, authorizer: scoped.authorizer, enqueue: async (...args) => void enqueued.push(args) } })
    const entryA = await dlq.record({ siteId: siteA.id, kind: 'job', refId: 'job-a', payload: { queue: 'q-a', name: 'a', data: {} }, attempts: 2, lastError: 'failed' })
    const entryB = await dlq.record({ siteId: siteB.id, kind: 'job', refId: 'job-b', payload: { queue: 'q-b', name: 'b', data: {} }, attempts: 3, lastError: 'failed' })
    const path = `/api/v1/admin/sites/dlq-a/dlq/${entryB.id}`, headers = { authorization: `Bearer ${scoped.token}` }
    const list = await app.request('/api/v1/admin/sites/dlq-a/dlq', { headers })
    assert.equal(list.status, 200); assert.deepEqual(((await list.json()) as { items: { id: string }[] }).items.map((x) => x.id), [entryA.id])
    assert.equal((await app.request(`${path}/replay`, { method: 'POST', headers })).status, 404)
    assert.equal((await app.request(path, { method: 'DELETE', headers })).status, 404)
    assert.deepEqual(await dlq.get(entryB.id), entryB); assert.deepEqual(enqueued, []); assert.deepEqual(marked, [])
    assert.equal((await app.request(`/api/v1/admin/sites/dlq-a/dlq/${entryA.id}/replay`, { method: 'POST', headers })).status, 200)
    assert.equal((await dlq.get(entryA.id))?.status, 'replayed'); assert.equal(enqueued.length, 1); assert.deepEqual(marked, [entryA.id])
    assert.equal((await app.request(`/api/v1/admin/sites/dlq-a/dlq/${entryA.id}`, { method: 'DELETE', headers })).status, 200)
    assert.equal(await dlq.get(entryA.id), null); assert.deepEqual(await dlq.get(entryB.id), entryB)
  })
})
