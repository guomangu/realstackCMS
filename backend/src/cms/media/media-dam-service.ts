import type { StorageDriver } from './storage-driver.js'
import type { MediaDamRecord, MediaDamStore } from './media-dam-store.js'
import { ApiError } from '../../lib/errors.js'
import { deleteMediaVariants } from './variant-cache.js'

export async function replaceMediaAsset(store: MediaDamStore, storage: StorageDriver, record: MediaDamRecord, input: { buffer: Buffer; filename: string; mimeType: string; altText?: string; caption?: string }): Promise<MediaDamRecord> {
  await storage.put(record.storageKey, input.buffer, input.mimeType)
  await deleteMediaVariants(record.storageKey)
  const updated = await store.patch(record.siteId, record.id, { filename: input.filename, mimeType: input.mimeType, sizeBytes: input.buffer.length, altText: input.altText ?? record.altText, caption: input.caption ?? record.caption })
  if (!updated) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.')
  return updated
}
