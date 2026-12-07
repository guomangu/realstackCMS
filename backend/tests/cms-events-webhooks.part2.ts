import { assert, describe, it, createApp, createEventBus, CmsEvent, isPublicIp, assertPublicHttpUrl, signWebhookPayload, verifyWebhookSignature, dispatchEvent, matchWebhooks, retryDelayMs, ApiError, createMemoryWebhookStore, createMemoryStores } from './cms-events-webhooks.support.js'
describe('signature HMAC webhooks', () => {
  it('signe/vérifie, refuse un mauvais secret, un payload altéré et un timestamp trop vieux', () => {
    const body = JSON.stringify({ hello: 'world' })
    const sig = signWebhookPayload('secret-1', body, 1_000_000)
    assert.ok(verifyWebhookSignature('secret-1', sig, body, 300, 1_000_050))
    assert.equal(verifyWebhookSignature('autre', sig, body, 300, 1_000_050), false)
    assert.equal(verifyWebhookSignature('secret-1', sig, body + 'x', 300, 1_000_050), false)
    assert.equal(verifyWebhookSignature('secret-1', sig, body, 10, 1_000_000 + 999), false)
  })
})
