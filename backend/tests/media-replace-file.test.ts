import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import { replaceMediaFile } from '../src/cms/media/media-edit-service.js'
import { readVariant } from '../src/cms/media/variant-cache.js'
import { makeDamStore, makeRecord, makeStorage } from './media-variant-route.support.js'
import {
  fileExists, hashA, otherKey,
  seedVariant, targetKey, variantPath, withMediaDir,
} from './media-variant-invalidation.support.js'

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

describe('media file replacement invalidation', () => {
  it('puts new bytes, invalidates cache, then patches metadata', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = [], record = makeRecord()
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      const sibling = variantPath(dir, otherKey, hashA, 'webp')
      await Promise.all([seedVariant(cached), seedVariant(sibling)])
      const store = makeDamStore(record, events, async () => {
        assert.equal(await readVariant(cached), null)
      })

      const result = await replaceMediaFile(
        { store, storage: makeStorage(events) },
        {
          siteId: record.siteId, mediaId: record.id, buffer: png,
          mimeType: 'image/png', originalName: 'replaced.png',
        },
      )

      assert.equal(result.filename, 'replaced.png')
      assert.deepEqual(events, ['put', 'patch'])
      assert.equal(await fileExists(sibling), true)
    })
  })

  it('preserves cache and metadata when storage put fails', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = [], record = makeRecord()
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      await seedVariant(cached)
      await assert.rejects(() => replaceMediaFile(
        { store: makeDamStore(record, events), storage: makeStorage(events, false, true) },
        {
          siteId: record.siteId, mediaId: record.id, buffer: png,
          mimeType: 'image/png', originalName: 'replaced.png',
        },
      ))
      assert.deepEqual(events, ['put'])
      assert.equal(await fileExists(cached), true)
    })
  })

  it('propagates cache I/O failure before metadata patch', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = [], record = makeRecord()
      await writeFile(path.join(dir, 'variants'), 'not-a-directory')
      await assert.rejects(() => replaceMediaFile(
        { store: makeDamStore(record, events), storage: makeStorage(events) },
        {
          siteId: record.siteId, mediaId: record.id, buffer: png,
          mimeType: 'image/png', originalName: 'replaced.png',
        },
      ))
      assert.deepEqual(events, ['put'])
    })
  })
})
