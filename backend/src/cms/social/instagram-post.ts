import type { DocumentRow } from '../documents/document-store.types.js'
import type { InstagramPost } from './social-store.js'

const text = (value: unknown): string => typeof value === 'string' ? value : ''
export function instagramPostFromDocument(row: DocumentRow): InstagramPost {
  const data = row.data ?? {}
  const media = data.media && typeof data.media === 'object' ? data.media as Record<string, unknown> : {}
  return {
    id: row.id, siteId: row.siteId, entityUid: row.entityUid, documentId: row.id, platform: 'instagram',
    caption: text(data.caption) || text(data.body) || text(data.title),
    mediaUrl: text(data.mediaUrl) || text(data.imageUrl) || text(media.url) || null,
    permalink: text(data.permalink) || (row.slug ? `/posts/${encodeURIComponent(row.slug)}` : null),
    status: 'published', publishedAt: row.publishedAt ? new Date(row.publishedAt) : null,
  }
}
