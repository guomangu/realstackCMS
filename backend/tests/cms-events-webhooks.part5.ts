import { assert, describe, it, createApp, createEventBus, CmsEvent, isPublicIp, assertPublicHttpUrl, signWebhookPayload, verifyWebhookSignature, dispatchEvent, matchWebhooks, retryDelayMs, ApiError, createMemoryWebhookStore, createMemoryStores } from './cms-events-webhooks.support.js'
describe('HTTP webhooks admin', () => {
  it('CRUD + test + SSRF sur création (refus 127.0.0.1) + liste deliveries', async () => {
    const stores = createMemoryStores()
    const webhooks = createMemoryWebhookStore()
    const app = createApp({
      adminWebhooks: { sites: stores.sites, webhooks, ipResolver: { resolve4: async () => ['93.184.216.34'] }, fetchImpl: (async () => new Response('ok', { status: 200 })) as typeof fetch, enqueue: async () => {} },
    })
    await stores.sites.create({ slug: 'demo', name: 'Démo' })

    const bad = await app.request('/api/v1/admin/sites/demo/webhooks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'x', url: 'http://127.0.0.1:9000/x', events: ['*'] }),
    })
    assert.equal(bad.status, 400)

    const created = await app.request('/api/v1/admin/sites/demo/webhooks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'ci', url: 'https://hooks.example.com/ci', events: ['document.published'] }),
    })
    assert.equal(created.status, 201)
    const hook = (await created.json()) as { id: string; hasSecret: boolean; secret?: string }
    assert.equal(hook.hasSecret, true)
    assert.equal(hook.secret, undefined) // jamais renvoyé en clair après création

    const list = await app.request('/api/v1/admin/sites/demo/webhooks')
    assert.equal(((await list.json()) as { items: unknown[] }).items.length, 1)

    const test = await app.request(`/api/v1/admin/sites/demo/webhooks/${hook.id}/test`, { method: 'POST' })
    assert.equal(test.status, 200)
    assert.deepEqual(await test.json(), { matched: 0, delivered: 0, retried: 0 }) // pas d'abonnement à webhook.test

    const deliveries = await app.request(`/api/v1/admin/sites/demo/webhooks/${hook.id}/deliveries`)
    assert.equal(deliveries.status, 200)

    const del = await app.request(`/api/v1/admin/sites/demo/webhooks/${hook.id}`, { method: 'DELETE' })
    assert.equal(del.status, 200)
  })
})
