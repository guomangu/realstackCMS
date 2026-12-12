import type { DocumentRow } from '../documents/document-store.types.js'
import type { InstagramPost } from './social-store.js'
import { mediaReferenceId } from '../documents/public-media-hydration.js'

const text = (value: unknown): string => typeof value === 'string' ? value : ''
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

export function instagramPostFromDocument(row: DocumentRow, mediaUrls: ReadonlyMap<string, string> = new Map()): InstagramPost {
  const data = record(row.data)
  const media = record(data.media)
  const firstMedia = Array.isArray(data.media) ? record(data.media[0]) : {}
  return {
    id: row.id, siteId: row.siteId, entityUid: row.entityUid, documentId: row.id, platform: 'instagram',
    caption: text(data.caption).trim() || text(data.body).trim() || text(data.title).trim(),
    mediaUrl: text(data.mediaUrl) || text(data.imageUrl) || text(media.url) || text(firstMedia.url) || (mediaReferenceId(data.media) ? mediaUrls.get(mediaReferenceId(data.media)!) : undefined) || null,
    permalink: text(data.permalink) || text(data.url) || (row.slug ? `/posts/${encodeURIComponent(row.slug)}` : null),
    status: 'published', publishedAt: row.publishedAt ? new Date(row.publishedAt) : null,
  }
}
