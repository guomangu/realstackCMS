import { randomUUID } from 'node:crypto'
import { bodyLimit } from 'hono/body-limit'
import type { Hono } from 'hono'
import { z } from 'zod'
import { MAX_MEDIA_BYTES } from '../cms/media/media-service.js'
import type { MediaRecord } from '../cms/media/media-repo.js'
import { ApiError } from '../lib/errors.js'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { createSocialInteractionContext } from './cms-public-social-helpers.js'
import { storyAuthors, storyItem } from './cms-public-social-story-helpers.js'

const CreateStory = z.object({ mediaId: z.uuid(), caption: z.string().trim().max(500).optional() })
const StoryCaption = z.string().trim().max(500)
const StoryId = z.uuid()
const storyBodyLimit = bodyLimit({ maxSize: MAX_MEDIA_BYTES + 64 * 1024 })
const isMultipart = (contentType: string | undefined) => /^multipart\/form-data(?:;|$)/i.test(contentType ?? '')
const missing = () => new ApiError(404, 'STORY_NOT_FOUND', 'Story introuvable.')

export function mountPublicSocialStoryRoutes(router: Hono, deps: PublicSocialInteractionDeps): void {
  if (!deps.storyViews) return
  const views = deps.storyViews, ctx = createSocialInteractionContext(deps)
  const base = '/api/v1/public/:siteSlug/social/stories'
  router.get(base, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const authors = await storyAuthors(deps, site.id, viewer!)
    const now = new Date().toISOString()
    const docs = await deps.documents.documents(site.id, 'story').findMany({
      status: 'published', sort: 'createdAt:desc', limit: 100,
      filters: { 'owner-id': { $in: [...authors.keys()] }, 'expires-at': { $gt: now } },
    })
    const ids = docs.items.map((doc) => doc.id), seen = new Set(await views.listSeenStoryIds(site.id, viewer!.id, ids))
    const rows = await Promise.all(docs.items.map((doc) => storyItem(deps, site.id, viewer!.id, doc, authors, seen)))
    return c.json({ items: rows.filter((item) => item !== null) })
  })
  router.post(base, async (c, next) => isMultipart(c.req.header('content-type')) ? storyBodyLimit(c, next) : next(), async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    let mediaId: string, caption: string | undefined, uploadedMediaId: string | undefined, media: MediaRecord | null
    if (isMultipart(c.req.header('content-type'))) {
      const body = await c.req.parseBody(), file = body.file
      if (!file || !(file instanceof File)) throw new ApiError(400, 'FILE_REQUIRED', 'Choisissez une photo pour votre story.')
      if (!deps.storyPhotoUpload) throw new ApiError(503, 'STORY_UPLOAD_UNAVAILABLE', 'L’envoi de photos est momentanément indisponible.')
      caption = StoryCaption.parse(typeof body.caption === 'string' ? body.caption : '') || undefined
      if (file.size > MAX_MEDIA_BYTES) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', `Fichier > ${MAX_MEDIA_BYTES / 1024 / 1024} Mo.`, { maxBytes: MAX_MEDIA_BYTES })
      const photo = await deps.storyPhotoUpload.upload({ siteId: site.id, filename: file.name || 'story', mimeType: file.type, buffer: Buffer.from(await file.arrayBuffer()), altText: '' })
      mediaId = uploadedMediaId = photo.id; media = photo
    } else {
      ({ mediaId, caption } = CreateStory.parse(await c.req.json().catch(() => ({}))))
      media = await deps.media?.findById(mediaId) ?? null
    }
    if (!media || media.siteId !== site.id) {
      if (uploadedMediaId) await deps.storyPhotoUpload?.rollback(uploadedMediaId).catch(() => undefined)
      throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.')
    }
    if (!media.mimeType.startsWith('image/')) {
      if (uploadedMediaId) await deps.storyPhotoUpload?.rollback(uploadedMediaId).catch(() => undefined)
      throw new ApiError(415, 'STORY_IMAGE_REQUIRED', 'Une image est requise pour une story.')
    }
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    const actor = { type: 'user' as const, id: viewer!.id, scopes: ['content:write'], allowedSiteIds: [site.id] }
    const api = deps.documents.documents(site.id, 'story')
    let createdId: string | undefined, publishedConfirmed = false
    try {
      const doc = await api.create({ slug: `story-${randomUUID()}`, status: 'draft', data: {
        media: mediaId, 'owner-id': viewer!.id, author: viewer!.username?.trim() || 'Membre', 'expires-at': expiresAt,
        ...(caption ? { caption } : {}),
      } }, actor)
      createdId = doc.id
      await api.publish(doc.id, {}, actor)
      const published = await api.findOne(doc.id, { status: 'published' })
      if (!published) throw new ApiError(500, 'STORY_PUBLISH_FAILED', 'La story n’a pas pu être publiée.')
      const authors = await storyAuthors(deps, site.id, viewer!)
      const story = await storyItem(deps, site.id, viewer!.id, published, authors, new Set())
      if (!story) throw new ApiError(500, 'STORY_RESPONSE_FAILED', 'La story publiée est indisponible.')
      publishedConfirmed = true
      if (uploadedMediaId) await deps.storyPhotoUpload?.afterPublish(uploadedMediaId).catch(() => undefined)
      return c.json({ story }, 201)
    } catch (error) {
      if (!publishedConfirmed && createdId) await api.delete(createdId, actor).catch(() => undefined)
      if (!publishedConfirmed && uploadedMediaId) await deps.storyPhotoUpload?.rollback(uploadedMediaId).catch(() => undefined)
      throw error
    }
  })
  router.post(`${base}/:storyId/seen`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const id = StoryId.parse(c.req.param('storyId')), doc = await ctx.document(site.id, 'story', id)
    const authors = await storyAuthors(deps, site.id, viewer!)
    if (!await storyItem(deps, site.id, viewer!.id, doc, authors, new Set())) throw missing()
    await views.markSeen(site.id, doc.id, viewer!.id)
    return c.json({ storyId: doc.id, seenByMe: true })
  })
  router.delete(`${base}/:storyId`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const id = StoryId.parse(c.req.param('storyId')), doc = await deps.documents.documents(site.id, 'story').findOne(id, { status: 'published' })
    if (!doc || (doc.data['owner-id'] ?? doc.data.ownerId) !== viewer!.id) throw missing()
    const actor = { type: 'user' as const, id: viewer!.id, scopes: ['content:write'], allowedSiteIds: [site.id] }
    await deps.documents.documents(site.id, 'story').delete(doc.id, actor)
    return c.json({ deleted: true, storyId: doc.id })
  })
}
