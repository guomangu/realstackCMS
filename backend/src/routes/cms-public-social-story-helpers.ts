import type { EndUser } from '../cms/auth/end-user-store.js'
import type { DocumentEnvelope } from '../cms/documents/document.types.js'
import { mediaReferenceId } from '../cms/documents/public-media-hydration.js'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'

export async function storyAuthors(deps: PublicSocialInteractionDeps, siteId: string, viewer: EndUser) {
  const following = await deps.store.listFollowing(siteId, viewer.id)
  const allowed = new Set([viewer.id, ...following])
  const users = (await deps.users.listUsers(siteId)).filter((user) => allowed.has(user.id) && user.confirmed && !user.blocked)
  const authors = new Map(users.map((user) => [user.id, user.username?.trim() || 'Membre']))
  authors.set(viewer.id, viewer.username?.trim() || 'Membre')
  return authors
}

export async function storyItem(
  deps: PublicSocialInteractionDeps, siteId: string, viewerId: string, doc: DocumentEnvelope,
  authors: Map<string, string>, seen: Set<string>, now = Date.now(),
) {
  const rawOwnerId = doc.data['owner-id'] ?? doc.data.ownerId
  const ownerId = typeof rawOwnerId === 'string' ? rawOwnerId : ''
  const author = authors.get(ownerId), expiresAt = String(doc.data['expires-at'] ?? doc.data.expiresAt ?? '')
  if (!author || !Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= now) return null
  const mediaId = mediaReferenceId(doc.data.media), media = mediaId ? await deps.media?.findById(mediaId) : null
  if (!media || media.siteId !== siteId || !media.mimeType.startsWith('image/')) return null
  return { id: doc.id, author, authorId: ownerId, media: media.url, altText: media.altText,
    ...(typeof doc.data.caption === 'string' ? { caption: doc.data.caption } : {}),
    createdAt: doc.createdAt, expiresAt, seenByMe: seen.has(doc.id), isOwn: ownerId === viewerId }
}
