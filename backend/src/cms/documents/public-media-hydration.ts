import type { MediaStore } from '../media/media-repo.js'

type PublicMedia = Pick<MediaStore, 'findById'>
type MediaReference = { id?: unknown; url?: unknown; altText?: unknown }

export function mediaReferenceId(value: unknown): string | null {
  const first = Array.isArray(value) ? value[0] : value
  if (typeof first === 'string') return first
  if (first && typeof first === 'object' && typeof (first as MediaReference).id === 'string') return (first as MediaReference).id as string
  return null
}

export async function publicMediaForReference(value: unknown, siteId: string, media?: PublicMedia) {
  const first = Array.isArray(value) ? value[0] : value
  if (first && typeof first === 'object' && typeof (first as MediaReference).url === 'string') {
    return { url: (first as MediaReference).url as string, altText: String((first as MediaReference).altText ?? '') }
  }
  const id = mediaReferenceId(value)
  if (!id || !media) return null
  const record = await media.findById(id)
  return record?.siteId === siteId ? { url: record.url, altText: record.altText } : null
}

export async function hydratePublicMedia<T extends { data?: Record<string, unknown> }>(document: T, siteId: string, media?: PublicMedia): Promise<T> {
  const data = document.data ?? {}
  const image = await publicMediaForReference(data.media, siteId, media)
  if (!image) return document
  const url = typeof data.imageUrl === 'string' ? data.imageUrl : typeof data.mediaUrl === 'string' ? data.mediaUrl : image.url
  return { ...document, data: { ...data, imageUrl: url, mediaUrl: url, imageAlt: image.altText } }
}
