import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import sharp from 'sharp'
import { createCmsMediaRouter } from '../src/routes/cms-media.js'
import { replaceMediaAsset } from '../src/cms/media/media-dam-service.js'
import type { StorageDriver } from '../src/cms/media/storage-driver.js'
import { hashParams, readVariant, variantPathFor } from '../src/cms/media/variant-cache.js'
import { resolveTransform } from '../src/cms/media/media-transformer.js'
import { makeDamStore, makeMediaStore, makeRecord, makeSites } from './media-variant-route.support.js'
import {
  fileExists, hashA, otherKey, seedVariant, variantPath, withMediaDir,
} from './media-variant-invalidation.support.js'

describe('media asset replacement cache invalidation', () => {
  it('never serves stale bytes and regenerates a variant from replacement bytes', async () => {
    await withMediaDir(async (dir) => {
      const oldBytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#ff0000' } }).png().toBuffer()
      const newBytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#0000ff' } }).png().toBuffer()
      const record = makeRecord(), events: string[] = []
      let stored = oldBytes
      const storage: StorageDriver = {
        get: async () => stored,
        put: async (_key, buffer) => { events.push('put'); stored = buffer },
        delete: async () => undefined,
      }
      const params = resolveTransform({ w: 4, format: 'png' })
      const cache = variantPathFor(record.storageKey, hashParams(params), '.png')
      const sibling = variantPath(dir, otherKey, hashA, 'webp')
      await seedVariant(sibling)
      const router = createCmsMediaRouter({
        sites: await makeSites(), media: makeMediaStore(record, events), storage,
      })
      const url = `/api/v1/cms/media-test/media/${record.id}/transform?w=4&format=png`
      const first = await router.request(url)
      const oldVariant = Buffer.from(await first.arrayBuffer())
      assert.equal(first.headers.get('x-cache'), 'miss')
      assert.deepEqual(await readVariant(cache), oldVariant)

      const store = makeDamStore(record, events, async () => {
        assert.equal(await readVariant(cache), null)
      })
      await replaceMediaAsset(store, storage, record, {
        buffer: newBytes, filename: 'replacement.png', mimeType: 'image/png',
      })
      assert.deepEqual(events.slice(-2), ['put', 'patch'])
      assert.equal(await fileExists(sibling), true)

      const regenerated = await router.request(url)
      const newVariant = Buffer.from(await regenerated.arrayBuffer())
      assert.equal(regenerated.headers.get('x-cache'), 'miss')
      assert.notDeepEqual(newVariant, oldVariant)
      assert.deepEqual(await readVariant(cache), newVariant)
      const cachedAgain = await router.request(url)
      assert.equal(cachedAgain.headers.get('x-cache'), 'hit')
      assert.deepEqual(Buffer.from(await cachedAgain.arrayBuffer()), newVariant)
    })
  })
})
