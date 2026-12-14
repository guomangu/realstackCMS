import assert from 'node:assert/strict'
import test from 'node:test'
import { deleteMediaStrict } from '../src/cms/media/media-storage.js'
import { createRetentionHarness, type RetentionCandidate } from './helpers/story-media-retention.support.js'

const candidate = (siteId: string, suffix: string, attempts = 1): RetentionCandidate => ({
  siteId, mediaId: `media-${suffix}`, storageKey: `11111111-1111-4111-8111-${suffix}.png`, attempts,
})
const now = new Date('2026-12-14T12:00:00.000Z')

test('batch enqueues, claims with a lease, then deletes storage, variants, and marks purged in order', async () => {
  const one = candidate('site-a', '111111111111'), two = candidate('site-b', '222222222222')
  const h = createRetentionHarness([[one, two]])
  assert.deepEqual(await h.run(now), { claimed: 2, purged: 2, retried: 0 })
  assert.deepEqual(h.events, [
    `enqueue:${now.toISOString()}:25`, `claim:${now.toISOString()}:25:3600`,
    `storage:${one.storageKey}`, `variants:${one.storageKey}`, `finalize:${one.siteId}:${one.mediaId}`, `purged:${one.siteId}:${one.mediaId}`,
    `storage:${two.storageKey}`, `variants:${two.storageKey}`, `finalize:${two.siteId}:${two.mediaId}`, `purged:${two.siteId}:${two.mediaId}`,
  ])
})

test('storage failure retries only that item while the remaining batch succeeds', async () => {
  const failed = candidate('site-a', '111111111111'), good = candidate('site-b', '222222222222')
  const h = createRetentionHarness([[failed, good]], { storage: async (key) => { if (key === failed.storageKey) throw new Error('disk unavailable') } })
  assert.deepEqual(await h.run(now), { claimed: 2, purged: 1, retried: 1 })
  assert.ok(h.events.includes(`retry:${failed.siteId}:${failed.mediaId}:2026-12-14T12:00:30.000Z:STORAGE_DELETE_FAILED`))
  assert.ok(!h.events.includes(`variants:${failed.storageKey}`)); assert.ok(!h.events.includes(`purged:${failed.siteId}:${failed.mediaId}`))
  assert.ok(h.events.indexOf(`purged:${good.siteId}:${good.mediaId}`) > h.events.indexOf(`storage:${good.storageKey}`))
})

test('invalid storage keys are retried without touching storage or variants', async () => {
  const invalid = { ...candidate('site-a', '111111111111'), storageKey: '../escape.png' }
  const h = createRetentionHarness([[invalid]])
  assert.deepEqual(await h.run(now), { claimed: 1, purged: 0, retried: 1 })
  assert.ok(h.events.includes(`retry:${invalid.siteId}:${invalid.mediaId}:2026-12-14T12:00:30.000Z:STORAGE_KEY_INVALID`))
  assert.equal(h.events.some((event) => event.startsWith('storage:') || event.startsWith('variants:')), false)
})

test('storage retry completes from its snapshot before deleting variants', async () => {
  const first = candidate('site-a', '111111111111'), retry = { ...first, attempts: 2 }, retryAt = new Date(now.getTime() + 30_000)
  let failOnce = true
  const h = createRetentionHarness([[first], [retry]], { storage: async () => { if (failOnce) { failOnce = false; throw new Error('storage offline') } } })
  assert.deepEqual(await h.run(now), { claimed: 1, purged: 0, retried: 1 })
  assert.ok(!h.events.includes(`variants:${first.storageKey}`))
  assert.deepEqual(await h.run(retryAt), { claimed: 1, purged: 1, retried: 0 })
  assert.ok(h.events.indexOf(`variants:${first.storageKey}`) > h.events.lastIndexOf(`storage:${first.storageKey}`))
})

test('strict disk delete ignores only ENOENT and propagates EACCES or EIO', async () => {
  const key = candidate('site-a', '111111111111').storageKey
  const error = (code: string) => Object.assign(new Error('simulated unlink failure'), { code })
  await deleteMediaStrict(key, async () => { throw error('ENOENT') })
  await assert.rejects(deleteMediaStrict(key, async () => { throw error('EACCES') }), { code: 'EACCES' })
  await assert.rejects(deleteMediaStrict(key, async () => { throw error('EIO') }), { code: 'EIO' })
})

test('EACCES from strict disk delete retries without finalizing, then resumes successfully', async () => {
  const first = candidate('site-a', '111111111111'), retry = { ...first, attempts: 2 }, retryAt = new Date(now.getTime() + 30_000)
  let deny = true
  const h = createRetentionHarness([[first], [retry]], {
    storage: async (key) => deleteMediaStrict(key, async () => {
      if (deny) { deny = false; throw Object.assign(new Error('permission denied'), { code: 'EACCES' }) }
    }),
  })
  assert.deepEqual(await h.run(now), { claimed: 1, purged: 0, retried: 1 })
  assert.ok(!h.events.includes(`variants:${first.storageKey}`)); assert.ok(!h.events.includes(`purged:${first.siteId}:${first.mediaId}`))
  assert.deepEqual(await h.run(retryAt), { claimed: 1, purged: 1, retried: 0 })
  assert.ok(h.events.indexOf(`variants:${first.storageKey}`) > h.events.lastIndexOf(`storage:${first.storageKey}`))
})

test('variant failure remains retryable and a later batch reuses the storage key snapshot', async () => {
  const first = candidate('site-a', '111111111111'), retry = { ...first, attempts: 2 }, retryAt = new Date(now.getTime() + 30_000)
  let failOnce = true
  const h = createRetentionHarness([[first], [retry]], { variants: async () => { if (failOnce) { failOnce = false; throw new Error('cache unavailable') } } })
  assert.deepEqual(await h.run(now), { claimed: 1, purged: 0, retried: 1 })
  assert.ok(h.events.includes(`retry:${first.siteId}:${first.mediaId}:${retryAt.toISOString()}:VARIANT_DELETE_FAILED`))
  assert.deepEqual(await h.run(retryAt), { claimed: 1, purged: 1, retried: 0 })
  assert.equal(h.events.filter((event) => event === `storage:${first.storageKey}`).length, 2)
  assert.equal(h.events.filter((event) => event === `variants:${first.storageKey}`).length, 2)
  assert.ok(h.events.at(-1)?.startsWith(`purged:${first.siteId}:${first.mediaId}`))
})

test('purge-finalize failure retries the idempotent storage and variant steps', async () => {
  const first = candidate('site-a', '111111111111'), retry = { ...first, attempts: 2 }, retryAt = new Date(now.getTime() + 30_000)
  let failOnce = true
  const h = createRetentionHarness([[first], [retry]], { finalize: async () => { if (failOnce) { failOnce = false; throw new Error('database unavailable') } } })
  assert.deepEqual(await h.run(now), { claimed: 1, purged: 0, retried: 1 })
  assert.ok(h.events.includes(`retry:${first.siteId}:${first.mediaId}:${retryAt.toISOString()}:PURGE_FINALIZE_FAILED`))
  assert.deepEqual(await h.run(retryAt), { claimed: 1, purged: 1, retried: 0 })
  assert.ok(h.events.indexOf(`variants:${first.storageKey}`) > h.events.indexOf(`storage:${first.storageKey}`))
})
