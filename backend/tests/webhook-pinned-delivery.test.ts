import assert from 'node:assert/strict'
import test from 'node:test'
import { deliverToWebhook } from '../src/cms/webhooks/webhook-deliver.js'
import type { WebhookDef } from '../src/cms/webhooks/webhook.types.js'

const webhook = { id: 'h1', siteId: 's1', name: 'hook', url: 'https://hooks.example.test:8443/path', secret: 'secret', events: ['*'], enabled: true, headers: {} } as WebhookDef
const publicIp = [{ address: '93.184.216.34', family: 4 as const }]

test('delivery passes the once-validated addresses to its transport without DNS/network', async () => {
  let lookups = 0, targetSeen: any, initSeen: any
  const result = await deliverToWebhook(webhook, 'test.event', '{}', 1, {
    lookupImpl: async (host) => { lookups++; assert.equal(host, 'hooks.example.test'); return publicIp },
    requestImpl: async (target, init) => { targetSeen = target; initSeen = init; return 204 },
  })
  assert.equal(lookups, 1)
  assert.equal(targetSeen.url.hostname, 'hooks.example.test')
  assert.deepEqual(targetSeen.addresses, publicIp)
  assert.equal(initSeen.headers.host, undefined)
  assert.match(initSeen.headers['x-realstack-signature'], /^t=\d+,v1=[0-9a-f]{64}$/)
  assert.deepEqual(result, { delivered: true, statusCode: 204, latencyMs: result.latencyMs, error: null })
})

test('delivery preserves timeout cancellation through the pinned transport seam', async () => {
  let aborted = false
  const result = await deliverToWebhook(webhook, 'test.event', '{}', 1, {
    timeoutMs: 2, lookupImpl: async () => publicIp,
    requestImpl: (_target, { signal }) => new Promise((_resolve, reject) => {
      const abort = () => { aborted = true; reject(new Error('aborted')) }
      if (signal.aborted) abort(); else signal.addEventListener('abort', abort, { once: true })
    }),
  })
  assert.equal(aborted, true)
  assert.equal(result.delivered, false)
  assert.equal(result.statusCode, null)
  assert.equal(result.error, 'aborted')
})
