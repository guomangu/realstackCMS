import { assert, describe, it, createApp, createEventBus, CmsEvent, isPublicIp, assertPublicHttpUrl, signWebhookPayload, verifyWebhookSignature, dispatchEvent, matchWebhooks, retryDelayMs, ApiError, createMemoryWebhookStore, createMemoryStores } from './cms-events-webhooks.support.js'
describe('dispatch webhooks', () => {
  const makeEvent = (siteId: string): CmsEvent => ({ type: 'document.published', siteId, documentId: 'd1', entityUid: 'article', occurredAt: new Date().toISOString() })

  it('matchWebhooks filtre par événement et wildcard', () => {
    const hooks = [
      { events: ['document.published'] },
      { events: ['*'] },
      { events: ['schema.updated'] },
    ] as never[]
    assert.equal(matchWebhooks(hooks, 'document.published').length, 2)
    assert.equal(matchWebhooks(hooks, 'schema.updated').length, 2)
  })

  it('livre avec signature, journalise, et enfile un retry sur HTTP 500', async () => {
    const webhooks = createMemoryWebhookStore()
    const sites = createMemoryStores().sites
    await sites.create({ slug: 'demo', name: 'Démo' })
    const site = (await sites.findBySlug('demo'))!
    await webhooks.create(site.id, { name: 'ci', url: 'https://hooks.example.com/ci', events: ['document.published'], secret: 'whsec_test', enabled: true, headers: {} })
    const event = makeEvent(site.id)

    const calls: { url: string; sig: string | undefined; event: string | undefined; body: unknown }[] = []
    const fetchImpl = (async (url: unknown, init?: RequestInit) => {
      calls.push({ url: String(url), sig: (init?.headers as Record<string, string>)['x-realstack-signature'], event: (init?.headers as Record<string, string>)['x-realstack-event'], body: init?.body })
      return new Response('nope', { status: 500 })
    }) as typeof fetch
    const enqueued: { queue: string; payload: unknown; delay?: number }[] = []
    const enqueue = async (queue: string, _name: string, payload: unknown, opts?: { delay?: number }) => {
      enqueued.push({ queue, payload, delay: opts?.delay })
    }

    const res = await dispatchEvent({ webhooks, fetchImpl, enqueue }, event)
    assert.deepEqual(res, { matched: 1, delivered: 0, retried: 1 })
    const ts = Math.floor(Date.now() / 1000)
    assert.equal(calls.length, 1)
    assert.match(calls[0].sig ?? '', /^t=\d+,v1=[0-9a-f]{64}$/)
    assert.equal(calls[0].event, 'document.published')
    assert.equal(enqueued.length, 1)
    assert.equal(enqueued[0].queue, 'cms-webhook-deliver')
    assert.equal(enqueued[0].delay, retryDelayMs(2))
    assert.equal(webhooks.deliveries.length, 1)
    assert.equal(webhooks.deliveries[0].delivered, false)
    assert.equal(webhooks.deliveries[0].statusCode, 500)

    // signature vérifiable côté récepteur contre le body réellement livré
    assert.ok(verifyWebhookSignature('whsec_test', calls[0].sig ?? '', String(calls[0].body), 300, ts))
    const delivered = JSON.parse(String(calls[0].body)) as { type: string; documentId: string }
    assert.equal(delivered.type, 'document.published')
    assert.equal(delivered.documentId, 'd1')
  })

  it('compte delivered=1 sur HTTP 200 et aucun retry', async () => {
    const webhooks = createMemoryWebhookStore()
    await webhooks.create('s1', { name: 'ok', url: 'https://hooks.example.com/ok', events: ['*'], secret: 'whsec_2', enabled: true, headers: {} })
    const event = makeEvent('s1')
    const fetchImpl = (async () => new Response('ok', { status: 200 })) as typeof fetch
    let enqueued = 0
    const res = await dispatchEvent({ webhooks, fetchImpl, enqueue: async () => { enqueued++ } }, event)
    assert.deepEqual(res, { matched: 1, delivered: 1, retried: 0 })
    assert.equal(enqueued, 0)
    assert.equal(webhooks.deliveries[0].delivered, true)
  })
})
