import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import { createCmsMediaRouter } from '../src/routes/cms-media.js'
import { makeMediaStore, makeRecord, makeSites, makeStorage } from './media-variant-route.support.js'
import {
  fileExists, hashA, otherKey,
  seedVariant, targetKey, variantPath, withMediaDir,
} from './media-variant-invalidation.support.js'

async function deleteOne(record: ReturnType<typeof makeRecord>, events: string[], failDelete = false) {
  const router = createCmsMediaRouter({
    sites: await makeSites(),
    media: makeMediaStore(record, events),
    storage: makeStorage(events, failDelete),
  })
  router.onError(() => new Response(null, { status: 500 }))
  return router.request(`/api/v1/cms/media-test/media/${record.id}`, { method: 'DELETE' })
}

describe('single media delete invalidates variants', () => {
  it('orders soft-delete and original delete before cache cleanup', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      const record = makeRecord()
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      const sibling = variantPath(dir, otherKey, hashA, 'webp')
      await Promise.all([seedVariant(cached), seedVariant(sibling)])

      const response = await deleteOne(record, events)

      assert.equal(response.status, 200)
      assert.deepEqual(events, ['softDelete', `storage.delete:${targetKey}`])
      assert.equal(await fileExists(cached), false)
      assert.equal(await fileExists(sibling), true)
    })
  })

  it('propagates original storage failure without clearing variants', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      await seedVariant(cached)

      const response = await deleteOne(makeRecord(), events, true)

      assert.equal(response.status, 500)
      assert.deepEqual(events, ['softDelete', `storage.delete:${targetKey}`])
      assert.equal(await fileExists(cached), true)
    })
  })

  it('propagates cache I/O failure after original storage deletion', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      await writeFile(path.join(dir, 'variants'), 'not-a-directory')

      const response = await deleteOne(makeRecord(), events)

      assert.equal(response.status, 500)
      assert.deepEqual(events, ['softDelete', `storage.delete:${targetKey}`])
    })
  })
})
