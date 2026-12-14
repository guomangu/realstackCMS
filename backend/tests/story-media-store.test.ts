import assert from 'node:assert/strict'
import test from 'node:test'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'

test('story scope marker survives processing metadata updates and remains sticky', async () => {
  const media = createMemoryMediaStore()
  const created = await media.create({ siteId: 'site-a', filename: 'photo.png', mimeType: 'image/png', sizeBytes: 8, storageKey: 'photo.png', url: '/api/v1/media/photo.png', altText: 'Photo' })
  await media.updateProcessed(created.id, { width: 10, height: 20, variants: { thumbnail: 'thumb.png' } })
  const scoped = await media.markStoryScoped(created.id)
  assert.equal(scoped.variants.storyScoped, true)
  assert.equal(scoped.variants.thumbnail, 'thumb.png')
  await media.updateProcessed(created.id, { width: 20, height: 30, variants: { storyScoped: false, large: 'large.png' } })
  const updated = await media.findById(created.id)
  assert.equal(updated?.variants.storyScoped, true)
  assert.equal(updated?.variants.large, 'large.png')
  assert.equal(updated?.altText, 'Photo')
})

test('story scope marker rejects a missing media record', async () => {
  const media = createMemoryMediaStore()
  await assert.rejects(media.markStoryScoped('missing'), { code: 'MEDIA_NOT_FOUND', status: 404 })
})
