import { assert, describe, it, createApp, createEventBus, CmsEvent, isPublicIp, assertPublicHttpUrl, signWebhookPayload, verifyWebhookSignature, dispatchEvent, matchWebhooks, retryDelayMs, ApiError, createMemoryWebhookStore, createMemoryStores } from './cms-events-webhooks.support.js'
describe('event bus', () => {
  it('émet vers les abonnés du type et du wildcard, capture les erreurs, unsubscribe fonctionne', async () => {
    const bus = createEventBus()
    const seen: string[] = []
    const off = bus.on('document.created', (e) => { seen.push(`typed:${e.type}:${e.documentId}`) })
    bus.on('*', (e) => { seen.push(`wild:${e.type}`) })
    bus.on('document.created', () => { throw new Error('boom') })
    const event = await bus.emit({ type: 'document.created', siteId: 's1', documentId: 'd1' })
    assert.ok(event.occurredAt)
    assert.deepEqual(seen.sort(), ['typed:document.created:d1', 'wild:document.created'])
    off()
    await bus.emit({ type: 'document.created', siteId: 's1' })
    assert.equal(bus.handlerCount('document.created'), 2) // wildcard + handler en erreur restants
  })
})
