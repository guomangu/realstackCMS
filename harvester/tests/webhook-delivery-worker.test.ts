import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { runWebhookDelivery, retryDelayMs, type WebhookDeliverDeps, type WebhookDeliverPayload } from '../src/core/webhook-delivery.js'

describe('webhook-deliver worker (logique pure)', () => {
  const makePayload = (attempt: number): WebhookDeliverPayload => ({
    webhookId: 'wh1',
    event: { type: 'document.published', siteId: 's1', documentId: 'd1', occurredAt: new Date().toISOString() },
    attempt,
  })

  it('livre sign\u00e9 (HMAC v\u00e9rifiable) et journalise, retry si HTTP 500 et attempt < 5', async () => {
    const deliveries: { statusCode: number | null; delivered: boolean; attempt: number }[] = []
    const retries: number[] = []
    let captured: { sig: string; body: string } | null = null
    const deps: WebhookDeliverDeps = {
      findWebhook: async () => ({ id: 'wh1', url: 'https://hooks.example.com/h', secret: 'whsec_x', enabled: true, headersJson: {} }),
      recordDelivery: async (d) => { deliveries.push({ statusCode: d.statusCode, delivered: d.delivered, attempt: d.attempt }) },
      fetchImpl: (async (_url: unknown, init?: RequestInit) => {
        captured = { sig: (init?.headers as Record<string, string>)['x-realstack-signature'], body: String(init?.body) }
        return new Response('err', { status: 500 })
      }) as typeof fetch,
      enqueueRetry: async (_p, next) => { retries.push(next) },
    }
    await runWebhookDelivery(deps, makePayload(2))
    assert.equal(deliveries.length, 1)
    assert.deepEqual(deliveries[0], { statusCode: 500, delivered: false, attempt: 2 })
    assert.deepEqual(retries, [3])
    assert.ok(captured)
    const { createHmac, timingSafeEqual } = await import('node:crypto')
    const t = Number(captured!.sig.split(',')[0].slice(2))
    const expected = createHmac('sha256', 'whsec_x').update(`${t}.${captured!.body}`).digest('hex')
    assert.ok(timingSafeEqual(Buffer.from(captured!.sig.split('=')[2]), Buffer.from(expected)))
  })

  it('\u00e9chec d\u00e9finitif (attempt = 5, HTTP 500) \u2192 entr\u00e9e DLQ, aucun retry', async () => {
    const dlq: { refId: string; attempts: number; lastError: string | null }[] = []
    const retries: number[] = []
    const deps: WebhookDeliverDeps = {
      findWebhook: async () => ({ id: 'wh1', url: 'https://x.example', secret: 's', enabled: true, headersJson: {} }),
      recordDelivery: async () => {},
      fetchImpl: (async () => new Response('err', { status: 500 })) as typeof fetch,
      enqueueRetry: async (_p, next) => { retries.push(next) },
      recordDlq: async (input) => { dlq.push({ refId: input.refId, attempts: input.attempts, lastError: input.lastError }) },
    }
    await runWebhookDelivery(deps, makePayload(5))
    assert.deepEqual(retries, [])
    assert.equal(dlq.length, 1)
    assert.equal(dlq[0].refId, 'wh1')
    assert.equal(dlq[0].attempts, 5)
    assert.equal(dlq[0].lastError, 'HTTP 500')
  })

  it('\u00e9chec r\u00e9seau d\u00e9finitif (exception) \u2192 entr\u00e9e DLQ avec message', async () => {
    const dlq: string[] = []
    const deps: WebhookDeliverDeps = {
      findWebhook: async () => ({ id: 'wh2', url: 'https://x.example', secret: 's', enabled: true, headersJson: {} }),
      recordDelivery: async () => {},
      fetchImpl: (async () => { throw new Error('ECONNREFUSED') }) as typeof fetch,
      recordDlq: async (input) => { dlq.push(input.lastError ?? '') },
    }
    await runWebhookDelivery(deps, makePayload(5))
    assert.deepEqual(dlq, ['ECONNREFUSED'])
  })

  it('ne retry pas au-del\u00e0 de 5 tentatives et ignore un webhook d\u00e9sactiv\u00e9', async () => {
    const retries: number[] = []
    const deps = (enabled: boolean): WebhookDeliverDeps => ({
      findWebhook: async () => ({ id: 'wh1', url: 'https://x.example', secret: 's', enabled, headersJson: {} }),
      recordDelivery: async () => {},
      fetchImpl: (async () => new Response('err', { status: 500 })) as typeof fetch,
      enqueueRetry: async (_p, next) => { retries.push(next) },
    })
    await runWebhookDelivery(deps(true), makePayload(6))
    await runWebhookDelivery(deps(false), makePayload(1))
    assert.deepEqual(retries, [])
    assert.equal(retryDelayMs(1), 30_000)
    assert.equal(retryDelayMs(5), 480_000)
    assert.equal(retryDelayMs(9), 15 * 60_000)
  })
})
