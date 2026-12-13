import assert from 'node:assert/strict'
import test from 'node:test'
import { assertPublicHttpUrl } from '../src/cms/webhooks/ssrf-guard.js'
import { ApiError } from '../src/lib/errors.js'
import { createApp } from '../src/app.js'
import { createMemoryWebhookStore } from './helpers/memory-webhook-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'

const public4 = '93.184.216.34'
const public6 = '2001:4860:4860::8888'
const noRecord = (code = 'ENODATA') => Object.assign(new Error('no record'), { code })
const resolve = (v4: () => Promise<string[]>, v6: () => Promise<string[]>) => ({ resolve4: v4, resolve6: v6 })
const isBlocked = (error: unknown) => error instanceof ApiError && error.code === 'SSRF_BLOCKED'
const isUnresolvable = (error: unknown) => error instanceof ApiError && error.code === 'SSRF_UNRESOLVABLE'

test('SSRF DNS guard checks every IPv4 and IPv6 answer', async () => {
  for (const address of ['::1', 'fd00::1', 'ff02::1', '2001:db8::1']) {
    await assert.rejects(() => assertPublicHttpUrl('https://hooks.example.com/x', {
      resolver: resolve(async () => [public4], async () => [address]),
    }), isBlocked)
  }
  const url = await assertPublicHttpUrl('https://hooks.example.com/x', {
    resolver: resolve(async () => [public4], async () => [public6]),
  })
  assert.equal(url.hostname, 'hooks.example.com')
  await assert.rejects(() => assertPublicHttpUrl('https://hooks.example.com/x', {
    resolver: resolve(async () => [public4, '10.0.0.1'], async () => [public6]),
  }), isBlocked)
})

test('SSRF DNS guard allows a genuinely single-stack public host', async () => {
  await assertPublicHttpUrl('https://v4.example.com/x', {
    resolver: resolve(async () => [public4], async () => { throw noRecord() }),
  })
  await assertPublicHttpUrl('https://v6.example.com/x', {
    resolver: resolve(async () => { throw noRecord('EAI_NODATA') }, async () => [public6]),
  })
})

test('SSRF DNS guard rejects unresolved names and resolver failures', async () => {
  await assert.rejects(() => assertPublicHttpUrl('https://none.example.com/x', {
    resolver: resolve(async () => { throw noRecord() }, async () => { throw noRecord() }),
  }), isUnresolvable)
  await assert.rejects(() => assertPublicHttpUrl('https://uncertain.example.com/x', {
    resolver: resolve(async () => [public4], async () => { throw new Error('DNS timeout') }),
  }), isUnresolvable)
  await assert.rejects(() => assertPublicHttpUrl('https://missing.example.com/x', {
    resolver: resolve(async () => { throw Object.assign(new Error('missing'), { code: 'ENOTFOUND' }) }, async () => [public6]),
  }), isUnresolvable)
})

test('webhook create and patch both enforce mixed-answer SSRF checks', async () => {
  const stores = createMemoryStores()
  const webhooks = createMemoryWebhookStore()
  let ipv6 = public6
  const app = createApp({ adminWebhooks: {
    sites: stores.sites, webhooks,
    ipResolver: { resolve4: async () => [public4], resolve6: async () => [ipv6] },
  } })
  await stores.sites.create({ slug: 'dual-stack', name: 'Dual stack' })
  ipv6 = '::1'
  const create = await app.request('/api/v1/admin/sites/dual-stack/webhooks', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'private v6', url: 'https://hooks.example.com/x', events: ['*'] }),
  })
  assert.equal(create.status, 400)
  ipv6 = public6
  const created = await app.request('/api/v1/admin/sites/dual-stack/webhooks', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'public', url: 'https://hooks.example.com/x', events: ['*'] }),
  })
  assert.equal(created.status, 201)
  const { id } = await created.json() as { id: string }
  ipv6 = 'fd00::1'
  const patch = await app.request(`/api/v1/admin/sites/dual-stack/webhooks/${id}`, {
    method: 'PATCH', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: 'https://hooks.example.com/next' }),
  })
  assert.equal(patch.status, 400)
})
