import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { MAX_MEDIA_BYTES } from '../src/cms/media/media-service.js'
import { createStoryPhotoUploadService } from '../src/cms/media/story-photo-upload.js'
import { LocalDiskDriver } from '../src/cms/media/storage-local.js'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])
const input = (mimeType: string, buffer = png) => ({ siteId: 'site-a', filename: 'photo.png', mimeType, buffer })
async function inMediaDir(run: () => Promise<void>) {
  const dir = await mkdtemp(path.join(tmpdir(), 'story-photo-')), previous = process.env.CMS_MEDIA_DIR
  process.env.CMS_MEDIA_DIR = dir
  try { await run() } finally { if (previous === undefined) delete process.env.CMS_MEDIA_DIR; else process.env.CMS_MEDIA_DIR = previous; await rm(dir, { recursive: true, force: true }) }
}
test('story photo upload accepts verified raster images and queues processing only after publish', async () => inMediaDir(async () => {
  const media = createMemoryMediaStore(), queued: string[] = [], storage = new LocalDiskDriver()
  const service = createStoryPhotoUploadService({ media, storage, enqueueProcess: async (id) => { queued.push(id) } })
  const record = await service.upload(input('image/png'))
  assert.equal(record.siteId, 'site-a'); assert.equal(record.mimeType, 'image/png')
  assert.deepEqual(await storage.get(record.storageKey), png); assert.deepEqual(queued, [])
  await service.afterPublish(record.id); await service.afterPublish(record.id)
  assert.deepEqual(queued, [record.id])
}))
test('story uploads reject vector, mismatched and oversized files without storing them', async () => inMediaDir(async () => {
  const media = createMemoryMediaStore(), storage = new LocalDiskDriver()
  const service = createStoryPhotoUploadService({ media, storage, enqueueProcess: async () => undefined })
  await assert.rejects(() => service.upload(input('image/svg+xml')), (e: any) => e.status === 415)
  await assert.rejects(() => service.upload(input('image/png', Buffer.from('not a PNG'))), (e: any) => e.code === 'INVALID_FILE_CONTENT')
  await assert.rejects(() => service.upload(input('image/png', Buffer.alloc(MAX_MEDIA_BYTES + 1))), (e: any) => e.status === 413)
  assert.equal(media.records.size, 0)
}))
test('rollback removes a newly uploaded photo and prevents later processing', async () => inMediaDir(async () => {
  const media = createMemoryMediaStore(), queued: string[] = [], storage = new LocalDiskDriver()
  const service = createStoryPhotoUploadService({ media, storage, enqueueProcess: async (id) => { queued.push(id) } })
  const record = await service.upload(input('image/png'))
  await service.rollback(record.id); await service.afterPublish(record.id)
  assert.equal(await media.findById(record.id), null); await assert.rejects(() => storage.get(record.storageKey))
  assert.deepEqual(queued, [])
}))
