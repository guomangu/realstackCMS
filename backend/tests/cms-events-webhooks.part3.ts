import { assert, describe, it, createApp, createEventBus, CmsEvent, isPublicIp, assertPublicHttpUrl, signWebhookPayload, verifyWebhookSignature, dispatchEvent, matchWebhooks, retryDelayMs, ApiError, createMemoryWebhookStore, createMemoryStores } from './cms-events-webhooks.support.js'
describe('garde SSRF', () => {
  it('bloque IP privées littérales et hôtes résolvant en privé, accepte une IP publique', async () => {
    assert.equal(isPublicIp('8.8.8.8'), true)
    for (const bad of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.0.5', '172.16.0.9', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '0.0.0.0']) {
      assert.equal(isPublicIp(bad), false, bad)
    }
    await assert.rejects(() => assertPublicHttpUrl('http://127.0.0.1/x'), (e: unknown) => e instanceof ApiError && e.code === 'SSRF_BLOCKED')
    await assert.rejects(() => assertPublicHttpUrl('http://169.254.169.254/latest/meta-data'), (e: unknown) => e instanceof ApiError && e.code === 'SSRF_BLOCKED')
    await assert.rejects(() => assertPublicHttpUrl('file:///etc/passwd'), (e: unknown) => e instanceof ApiError && e.code === 'INVALID_URL_PROTOCOL')
    await assert.rejects(
      () => assertPublicHttpUrl('http://interne.local/', { resolver: { resolve4: async () => ['10.0.0.8'] } }),
      (e: unknown) => e instanceof ApiError && e.code === 'SSRF_BLOCKED'
    )
    const url = await assertPublicHttpUrl('https://hooks.example.com/x', { resolver: { resolve4: async () => ['93.184.216.34'] } })
    assert.equal(url.hostname, 'hooks.example.com')
    await assert.rejects(
      () => assertPublicHttpUrl('http://rien.local/', { resolver: { resolve4: async () => { throw new Error('NXDOMAIN') } } }),
      (e: unknown) => e instanceof ApiError && e.code === 'SSRF_UNRESOLVABLE'
    )
  })
})
