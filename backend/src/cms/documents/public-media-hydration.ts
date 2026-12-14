import type { MediaStore } from '../media/media-repo.js'

type PublicMedia = Pick<MediaStore, 'findById'>
type MediaReference = { id?: unknown; url?: unknown; altText?: unknown }

export function mediaReferenceId(value: unknown): string | null {
  const first = Array.isArray(value) ? value[0] : value
  if (typeof first === 'string') return first
  return first && typeof first === 'object' && typeof (first as MediaReference).id === 'string' ? (first as MediaReference).id as string : null
}

export function isExpiredStory(document: { entityUid?: unknown; data?: Record<string, unknown> }, now = Date.now()): boolean {
  if (document.entityUid !== 'story') return false
  const expiresAt = String(document.data?.['expires-at'] ?? document.data?.expiresAt ?? ''), expiry = Date.parse(expiresAt)
  return !Number.isFinite(expiry) || expiry <= now
}

const isManagedMediaUrl = (value: unknown) => typeof value === 'string' && /(?:^|\/)api\/v1\/media(?:\/|$)/i.test(value)
function stripInlineMediaUrl(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripInlineMediaUrl)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'url').map(([key, item]) => [key, stripInlineMediaUrl(item)]))
}
function scrubStoryMedia<T extends { data?: Record<string, unknown> }>(document: T): T {
  const { media: _media, imageUrl: _imageUrl, mediaUrl: _mediaUrl, imageAlt: _imageAlt, ...data } = document.data ?? {}
  return { ...document, data } as T
}

export async function publicMediaForReference(value: unknown, siteId: string, media?: PublicMedia, entityUid?: string) {
  if (entityUid === 'story') return null
  const id = mediaReferenceId(value)
  if (!id || !media) return null
  const record = await media.findById(id)
  return record?.siteId === siteId && record.variants.storyScoped !== true ? { url: record.url, altText: record.altText } : null
}

export async function hydratePublicMedia<T extends { entityUid?: string; data?: Record<string, unknown> }>(document: T, siteId: string, media?: PublicMedia, entityUid = document.entityUid ?? ''): Promise<T> {
  const data = document.data ?? {}
  if (entityUid === 'story') return scrubStoryMedia(document)
  const image = await publicMediaForReference(data.media, siteId, media, entityUid)
  const safeData = { ...data }
  if (data.media !== undefined) safeData.media = stripInlineMediaUrl(data.media)
  if (!image) {
    if (data.media !== undefined || isManagedMediaUrl(data.imageUrl) || isManagedMediaUrl(data.mediaUrl)) {
      delete safeData.imageUrl; delete safeData.mediaUrl; delete safeData.imageAlt
    }
    return { ...document, data: safeData }
  }
  const chosen = typeof data.imageUrl === 'string' && !isManagedMediaUrl(data.imageUrl) ? data.imageUrl : typeof data.mediaUrl === 'string' && !isManagedMediaUrl(data.mediaUrl) ? data.mediaUrl : image.url
  return { ...document, data: { ...safeData, imageUrl: chosen, mediaUrl: chosen, imageAlt: image.altText } }
}
