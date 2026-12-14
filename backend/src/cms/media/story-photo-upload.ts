import { ApiError } from '../../lib/errors.js'
import { uploadMedia } from './media-service.js'
import { deleteMediaVariants } from './variant-cache.js'
import type { MediaRecord, MediaStore } from './media-repo.js'
import type { StorageDriver } from './storage-driver.js'

const RASTER_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

export interface StoryPhotoUploadInput {
  siteId: string
  filename: string
  mimeType: string
  buffer: Buffer
  altText?: string
}

export interface StoryPhotoUploadService {
  upload(input: StoryPhotoUploadInput): Promise<MediaRecord>
  afterPublish(mediaId: string): Promise<void>
  rollback(mediaId: string): Promise<void>
}

export function createStoryPhotoUploadService(deps: {
  media: MediaStore
  storage: StorageDriver
  enqueueProcess: (mediaId: string) => Promise<void>
}): StoryPhotoUploadService {
  const pending = new Set<string>()
  return {
    upload: async (input) => {
      if (!RASTER_MIMES.has(input.mimeType)) {
        throw new ApiError(415, 'STORY_IMAGE_REQUIRED', 'Une image JPEG, PNG, WebP ou GIF est requise.')
      }
      const record = await uploadMedia({ media: deps.media, storage: deps.storage }, input)
      let marked: MediaRecord
      try { marked = await deps.media.markStoryScoped(record.id) }
      catch (error) {
        await Promise.allSettled([deps.media.softDelete(record.id), deps.storage.delete(record.storageKey), deleteMediaVariants(record.storageKey)])
        throw error
      }
      pending.add(record.id)
      return marked
    },
    afterPublish: async (mediaId) => {
      if (!pending.delete(mediaId)) return
      try { await deps.enqueueProcess(mediaId) }
      catch (error) { console.error('[stories] media processing enqueue:', error) }
    },
    rollback: async (mediaId) => {
      if (!pending.delete(mediaId)) return
      const record = await deps.media.findById(mediaId)
      if (!record) return
      await deps.media.softDelete(record.id)
      const outcomes = await Promise.allSettled([
        deps.storage.delete(record.storageKey), deleteMediaVariants(record.storageKey),
      ])
      const failed = outcomes.find((outcome) => outcome.status === 'rejected')
      if (failed?.status === 'rejected') throw failed.reason
    },
  }
}
