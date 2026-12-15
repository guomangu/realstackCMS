import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { createCmsMediaRouter } from '../src/routes/cms-media.js'
import { createCommercePublicRouter } from '../src/routes/cms-commerce-public.js'

test('media read is authorized and cannot cross site ownership', async () => {
  const router = createCmsMediaRouter({ sites: { findBySlug: async () => ({ id: 'site-a' }) } as any,
    media: { findById: async () => ({ id: 'media-b', siteId: 'site-b' }) } as any,
    authorizer: { authorize: async () => ({}) } as any })
  assert.notEqual((await router.request('/api/v1/cms/a/media/media-b')).status, 200)
})

test('SVG media response is sandboxed and served as attachment', async () => {
  const router = createCmsMediaRouter({ sites: {} as any,
    media: { findByStorageKey: async () => ({ storageKey: 'key', mimeType: 'image/svg+xml', variants: {} }) } as any,
    storage: { get: async () => Buffer.from('<svg/>') } as any })
  const response = await router.request('/api/v1/media/key')
  assert.equal(response.headers.get('content-security-policy'), "sandbox; default-src 'none'")
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(response.headers.get('content-disposition'), 'attachment')
})

test('payment webhook requires configured secret and scopes recording to its site', async () => {
  const previous = process.env.COMMERCE_WEBHOOK_SECRET
  process.env.COMMERCE_WEBHOOK_SECRET = 'regression-secret'
  let received: unknown[] = []
  const router = createCommercePublicRouter({ sites: { findBySlug: async () => ({ id: 'site-a' }) } as any,
    commerce: { recordPaymentWebhook: async (...args: unknown[]) => { received = args } } as any })
  const body = JSON.stringify({ orderId: 'order-a', status: 'paid' })
  const sig = createHmac('sha256', 'regression-secret').update(body).digest('hex')
  const response = await router.request('/api/v1/render/a/webhooks/payment', { method: 'POST', headers: { 'x-commerce-signature': sig }, body })
  assert.equal(response.status, 200)
  assert.equal(received[2], 'site-a')
  if (previous === undefined) delete process.env.COMMERCE_WEBHOOK_SECRET
  else process.env.COMMERCE_WEBHOOK_SECRET = previous
})

test('payment webhook fails closed without a production secret', async () => {
  const previous = process.env.COMMERCE_WEBHOOK_SECRET, mode = process.env.NODE_ENV
  delete process.env.COMMERCE_WEBHOOK_SECRET
  process.env.NODE_ENV = 'production'
  const router = createCommercePublicRouter({ sites: {} as any, commerce: {} as any })
  const response = await router.request('/api/v1/render/a/webhooks/payment', { method: 'POST', body: '{}' })
  assert.notEqual(response.status, 200)
  if (previous !== undefined) process.env.COMMERCE_WEBHOOK_SECRET = previous
  if (mode === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = mode
})
