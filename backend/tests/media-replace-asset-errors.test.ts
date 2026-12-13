import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import { replaceMediaAsset } from '../src/cms/media/media-dam-service.js'
import { makeDamStore, makeRecord, makeStorage } from './media-variant-route.support.js'
import {
  fileExists, hashA, seedVariant,
  targetKey, variantPath, withMediaDir,
} from './media-variant-invalidation.support.js'

describe('media asset replacement failures', () => {
  it('preserves cache and metadata when storage put fails', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = [], record = makeRecord()
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      await seedVariant(cached)
      await assert.rejects(() => replaceMediaAsset(
        makeDamStore(record, events), makeStorage(events, false, true), record,
        { buffer: Buffer.from('new'), filename: 'new.png', mimeType: 'image/png' },
      ))
      assert.deepEqual(events, ['put'])
      assert.equal(await fileExists(cached), true)
    })
  })

  it('propagates cache I/O failure before metadata patch', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = [], record = makeRecord()
      await writeFile(path.join(dir, 'variants'), 'not-a-directory')
      await assert.rejects(() => replaceMediaAsset(
        makeDamStore(record, events), makeStorage(events), record,
        { buffer: Buffer.from('new'), filename: 'new.png', mimeType: 'image/png' },
      ))
      assert.deepEqual(events, ['put'])
    })
  })
})
