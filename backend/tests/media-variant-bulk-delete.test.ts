import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import { createMediaDamRouter } from '../src/routes/cms-media-dam.js'
import {
  makeDamStore, makeMediaStore, makeRecord, makeSites, makeStorage, makeStorageForKey,
} from './media-variant-route.support.js'
import {
  fileExists, hashA, otherKey, seedVariant, targetKey, variantPath,
  withMediaDir,
} from './media-variant-invalidation.support.js'

async function bulkDelete(records: ReturnType<typeof makeRecord>[], events: string[], failKey?: string) {
  const first = records[0]
  const dam = {
    ...makeDamStore(first, events),
    delete: async () => { events.push('softDelete'); return records },
  }
  const router = createMediaDamRouter({
    sites: await makeSites(),
    media: makeMediaStore(first, events),
    dam,
    storage: failKey ? makeStorageForKey(events, failKey) : makeStorage(events),
  })
  router.onError(() => new Response(null, { status: 500 }))
  return router.request('/api/v1/cms/media-test/media/bulk-delete', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ids: records.map((record) => record.id) }),
  })
}

async function waitForState(file: string, expected: boolean): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (await fileExists(file) === expected) return
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  assert.equal(await fileExists(file), expected)
}

describe('bulk media delete invalidates variants', () => {
  it('orders soft-delete and original delete before cache cleanup', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      const record = makeRecord()
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      const sibling = variantPath(dir, otherKey, hashA, 'webp')
      await Promise.all([seedVariant(cached), seedVariant(sibling)])
      const response = await bulkDelete([record], events)
      assert.equal(response.status, 200)
      assert.deepEqual(events, ['softDelete', `storage.delete:${targetKey}`])
      assert.equal(await fileExists(cached), false)
      assert.equal(await fileExists(sibling), true)
    })
  })

  it('preserves cache when storage delete fails and propagates the error', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      await seedVariant(cached)
      const response = await bulkDelete([makeRecord()], events, targetKey)
      assert.equal(response.status, 500)
      assert.deepEqual(events, ['softDelete', `storage.delete:${targetKey}`])
      assert.equal(await fileExists(cached), true)
    })
  })

  it('cleans successful keys only when a bulk storage delete partly fails', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      const first = makeRecord()
      const second = { ...first, id: 'media-2', storageKey: otherKey }
      const firstVariant = variantPath(dir, targetKey, hashA, 'webp')
      const secondVariant = variantPath(dir, otherKey, hashA, 'webp')
      await Promise.all([seedVariant(firstVariant), seedVariant(secondVariant)])
      const response = await bulkDelete([first, second], events, otherKey)
      assert.equal(response.status, 500)
      assert.equal(events[0], 'softDelete')
      assert.deepEqual(new Set(events.slice(1)), new Set([
        `storage.delete:${targetKey}`, `storage.delete:${otherKey}`,
      ]))
      await waitForState(firstVariant, false)
      assert.equal(await fileExists(secondVariant), true)
    })
  })

  it('propagates cache I/O failure after original storage deletion', async () => {
    await withMediaDir(async (dir) => {
      const events: string[] = []
      await writeFile(path.join(dir, 'variants'), 'not-a-directory')

      const response = await bulkDelete([makeRecord()], events)

      assert.equal(response.status, 500)
      assert.deepEqual(events, ['softDelete', `storage.delete:${targetKey}`])
    })
  })
})
