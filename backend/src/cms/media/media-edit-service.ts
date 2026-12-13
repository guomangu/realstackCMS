import type { MediaDamRecord, MediaDamStore } from './media-dam-store.js'
import type { StorageDriver } from './storage-driver.js'
import { validateMediaContent } from './media-validation.js'
import { deleteMediaVariants } from './variant-cache.js'

export interface MediaEditDeps { store: MediaDamStore; storage: StorageDriver }
export interface MediaEditInput { siteId: string; mediaId: string; altText?: string; crop?: unknown; rotateDeg?: number; flipH?: boolean; flipV?: boolean }
const MAX_IMAGE_BYTES = 25 * 1024 * 1024
async function find(deps: MediaEditDeps, siteId: string, mediaId: string): Promise<MediaDamRecord> {
  const result = await deps.store.list(siteId, { limit: 500 })
  const media = result.items.find((item) => item.id === mediaId)
  if (!media) throw new Error('Media not found')
  return media
}
export async function updateMediaEditMeta(deps: MediaEditDeps, input: MediaEditInput): Promise<MediaDamRecord> {
  const media = await find(deps, input.siteId, input.mediaId)
  const edits: Record<string, unknown> = {}
  if (input.crop !== undefined) edits.crop = input.crop
  if (input.rotateDeg !== undefined) edits.rotateDeg = input.rotateDeg
  if (input.flipH !== undefined) edits.flipH = input.flipH
  if (input.flipV !== undefined) edits.flipV = input.flipV
  const updated = await deps.store.patch(input.siteId, media.id, { altText: input.altText ?? media.altText, variants: { ...media.variants, edits: { ...(media.variants.edits as object ?? {}), ...edits } } })
  if (!updated) throw new Error('Media not found')
  return updated
}
export async function replaceMediaFile(deps: MediaEditDeps, input: { siteId: string; mediaId: string; buffer: Buffer; mimeType: string; originalName: string }): Promise<MediaDamRecord> {
  const media = await find(deps, input.siteId, input.mediaId)
  if (!input.buffer.length || input.buffer.length > MAX_IMAGE_BYTES) throw new Error('Image size is invalid')
  const content = validateMediaContent(input.mimeType, input.buffer)
  await deps.storage.put(media.storageKey, content, input.mimeType)
  await deleteMediaVariants(media.storageKey)
  const updated = await deps.store.patch(input.siteId, media.id, { filename: input.originalName, mimeType: input.mimeType, sizeBytes: content.length })
  if (!updated) throw new Error('Media not found')
  return updated
}
