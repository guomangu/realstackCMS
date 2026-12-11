import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { processMediaJob, type MediaProcessorDeps } from '../src/workers/media-processor.worker.js'
import { pngBuffer } from './test-image-buffers.js'

describe('media-processor worker (logique pure)', () => {
  it('met \u00e0 jour dimensions + variantes, ignore un m\u00e9dia supprim\u00e9 (idempotent)', async () => {
    const updates: { mediaId: string; patch: { width: number | null } }[] = []
    const deps: MediaProcessorDeps = {
      readFileBytes: async () => pngBuffer(800, 600),
      findMedia: async (id) => (id === 'gone' ? { id, storageKey: 'k', deletedAt: new Date(), variants: {} } : { id, storageKey: 'k.png', deletedAt: null, variants: {} }),
      updateMedia: async (mediaId, patch) => {
        updates.push({ mediaId, patch })
      },
    }
    await processMediaJob(deps, { mediaId: 'm1' })
    assert.equal(updates.length, 1)
    assert.equal(updates[0].patch.width, 800)
    await processMediaJob(deps, { mediaId: 'gone' })
    assert.equal(updates.length, 1, 'm\u00e9dia supprim\u00e9 ignor\u00e9')
  })
})
