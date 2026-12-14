import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { EndUser } from '../cms/auth/end-user-store.js'
import { mediaReferenceId } from '../cms/documents/public-media-hydration.js'
import type { DocumentEnvelope } from '../cms/documents/document.types.js'
import type { MediaRecord } from '../cms/media/media-repo.js'
import { MAX_MEDIA_BYTES } from '../cms/media/media-service.js'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { ApiError } from '../lib/errors.js'

const RASTER_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const Caption = z.string().trim().max(500)
const storyPayload = (siteId: string, storyId: string, mediaId: string, expiresAt: string) => ['story-media:v1', siteId, storyId, mediaId, expiresAt].join('\0')
export const isStoryRasterMime = (mimeType: string) => RASTER_MIMES.has(mimeType)

export function signStoryMedia(secret: string, siteId: string, storyId: string, mediaId: string, expiresAt: string): string {
  return createHmac('sha256', secret).update(storyPayload(siteId, storyId, mediaId, expiresAt)).digest('hex')
}
export function verifyStoryMediaSignature(secret: string, siteId: string, storyId: string, mediaId: string, expiresAt: string, signature: string): boolean {
  if (!/^[\da-f]{64}$/i.test(signature)) return false
  const expected = Buffer.from(signStoryMedia(secret, siteId, storyId, mediaId, expiresAt), 'hex'), actual = Buffer.from(signature, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
export function signedStoryMediaUrl(secret: string, slug: string, siteId: string, storyId: string, mediaId: string, expiresAt: string): string {
  const sig = signStoryMedia(secret, siteId, storyId, mediaId, expiresAt)
  return `/api/v1/public/${encodeURIComponent(slug)}/social/stories/${encodeURIComponent(storyId)}/media?sig=${sig}`
}

export async function storyAuthors(deps: PublicSocialInteractionDeps, siteId: string, viewer: EndUser) {
  const following = await deps.store.listFollowing(siteId, viewer.id), allowed = new Set([viewer.id, ...following])
  const users = (await deps.users.listUsers(siteId)).filter((user) => allowed.has(user.id) && user.confirmed && !user.blocked)
  const authors = new Map(users.map((user) => [user.id, user.username?.trim() || 'Membre']))
  authors.set(viewer.id, viewer.username?.trim() || 'Membre')
  return authors
}

export async function storyItem(deps: PublicSocialInteractionDeps, slug: string, siteId: string, viewerId: string,
  doc: DocumentEnvelope, authors: Map<string, string>, seen: Set<string>, now = Date.now()) {
  const rawOwnerId = doc.data['owner-id'] ?? doc.data.ownerId, ownerId = typeof rawOwnerId === 'string' ? rawOwnerId : ''
  const author = authors.get(ownerId), expiresAt = String(doc.data['expires-at'] ?? doc.data.expiresAt ?? '')
  if (!author || !Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= now) return null
  const mediaId = mediaReferenceId(doc.data.media), media = mediaId ? await deps.media?.findById(mediaId) : null
  if (!media || media.siteId !== siteId || !isStoryRasterMime(media.mimeType)) return null
  return { id: doc.id, author, authorId: ownerId, media: signedStoryMediaUrl(deps.secret, slug, siteId, doc.id, media.id, expiresAt), altText: media.altText,
    ...(typeof doc.data.caption === 'string' ? { caption: doc.data.caption } : {}), createdAt: doc.createdAt, expiresAt, seenByMe: seen.has(doc.id), isOwn: ownerId === viewerId }
}

export async function uploadStoryFile(deps: PublicSocialInteractionDeps, siteId: string, file: File, caption: string) {
  if (!deps.storyPhotoUpload) throw new ApiError(503, 'STORY_UPLOAD_UNAVAILABLE', 'L’envoi de photos est momentanément indisponible.')
  if (file.size > MAX_MEDIA_BYTES) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', `Fichier > ${MAX_MEDIA_BYTES / 1024 / 1024} Mo.`, { maxBytes: MAX_MEDIA_BYTES })
  const checkedCaption = Caption.parse(caption) || undefined
  const photo = await deps.storyPhotoUpload.upload({ siteId, filename: file.name || 'story', mimeType: file.type, buffer: Buffer.from(await file.arrayBuffer()), altText: '' })
  return { photo, caption: checkedCaption }
}

export async function cloneStoryPhoto(deps: PublicSocialInteractionDeps, siteId: string, mediaId: string) {
  if (!deps.storyPhotoUpload) throw new ApiError(503, 'STORY_UPLOAD_UNAVAILABLE', 'L’envoi de photos est momentanément indisponible.')
  const source = await deps.media?.findById(mediaId)
  if (!source || source.siteId !== siteId) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.')
  if (!RASTER_MIMES.has(source.mimeType)) throw new ApiError(415, 'STORY_IMAGE_REQUIRED', 'Une image raster est requise pour une story.')
  if (!deps.storage) throw new ApiError(503, 'STORY_UPLOAD_UNAVAILABLE', 'Le stockage média est momentanément indisponible.')
  const buffer = await deps.storage.get(source.storageKey)
  return deps.storyPhotoUpload.upload({ siteId, filename: source.filename, mimeType: source.mimeType, buffer, altText: source.altText })
}

export async function publishStory(deps: PublicSocialInteractionDeps, site: { id: string; slug: string }, viewer: EndUser,
  photo: MediaRecord, caption?: string) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  const actor = { type: 'user' as const, id: viewer.id, scopes: ['content:write'], allowedSiteIds: [site.id] }
  const api = deps.documents.documents(site.id, 'story'); let createdId: string | undefined, confirmed = false
  try {
    const doc = await api.create({ slug: `story-${randomUUID()}`, status: 'draft', data: {
      media: photo.id, 'owner-id': viewer.id, author: viewer.username?.trim() || 'Membre', 'expires-at': expiresAt, ...(caption ? { caption } : {}),
    } }, actor)
    createdId = doc.id; await api.publish(doc.id, {}, actor)
    const published = await api.findOne(doc.id, { status: 'published' })
    if (!published) throw new ApiError(500, 'STORY_PUBLISH_FAILED', 'La story n’a pas pu être publiée.')
    const authors = await storyAuthors(deps, site.id, viewer), story = await storyItem(deps, site.slug, site.id, viewer.id, published, authors, new Set())
    if (!story) throw new ApiError(500, 'STORY_RESPONSE_FAILED', 'La story publiée est indisponible.')
    confirmed = true; await deps.storyPhotoUpload?.afterPublish(photo.id).catch(() => undefined)
    return story
  } catch (error) {
    if (!confirmed && createdId) await api.delete(createdId, actor).catch(() => undefined)
    if (!confirmed) await deps.storyPhotoUpload?.rollback(photo.id).catch(() => undefined)
    throw error
  }
}
