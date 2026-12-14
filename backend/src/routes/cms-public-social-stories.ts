import { bodyLimit } from 'hono/body-limit'
import type { Hono } from 'hono'
import { z } from 'zod'
import { MAX_MEDIA_BYTES } from '../cms/media/media-service.js'
import { mediaReferenceId } from '../cms/documents/public-media-hydration.js'
import { ApiError } from '../lib/errors.js'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { createSocialInteractionContext } from './cms-public-social-helpers.js'
import { cloneStoryPhoto, isStoryRasterMime, publishStory, storyAuthors, storyItem, uploadStoryFile, verifyStoryMediaSignature } from './cms-public-social-story-helpers.js'

const CreateStory = z.object({ mediaId: z.uuid(), caption: z.string().trim().max(500).optional() })
const StoryId = z.uuid(), storyBodyLimit = bodyLimit({ maxSize: MAX_MEDIA_BYTES + 64 * 1024 })
const isMultipart = (type: string | undefined) => /^multipart\/form-data(?:;|$)/i.test(type ?? '')
const missing = () => new ApiError(404, 'STORY_NOT_FOUND', 'Story introuvable.')

export function mountPublicSocialStoryRoutes(router: Hono, deps: PublicSocialInteractionDeps): void {
  if (!deps.storyViews) return
  const views = deps.storyViews, ctx = createSocialInteractionContext(deps), base = '/api/v1/public/:siteSlug/social/stories'
  router.use(base, async (c, next) => { c.header('cache-control', 'no-store'); await next() })
  router.use(`${base}/*`, async (c, next) => { c.header('cache-control', 'no-store'); await next() })
  router.get(base, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true), authors = await storyAuthors(deps, site.id, viewer!)
    const docs = await deps.documents.documents(site.id, 'story').findMany({ status: 'published', sort: 'createdAt:desc', limit: 100, filters: { 'owner-id': { $in: [...authors.keys()] }, 'expires-at': { $gt: new Date().toISOString() } } })
    const ids = docs.items.map((doc) => doc.id), seen = new Set(await views.listSeenStoryIds(site.id, viewer!.id, ids))
    const rows = await Promise.all(docs.items.map((doc) => storyItem(deps, site.slug, site.id, viewer!.id, doc, authors, seen)))
    return c.json({ items: rows.filter((item) => item !== null) }, 200, { 'cache-control': 'no-store' })
  })
  router.post(base, async (c, next) => isMultipart(c.req.header('content-type')) ? storyBodyLimit(c, next) : next(), async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    let photo, caption: string | undefined
    if (isMultipart(c.req.header('content-type'))) {
      const body = await c.req.parseBody(), file = body.file
      if (!file || !(file instanceof File)) { throw new ApiError(400, 'FILE_REQUIRED', 'Choisissez une photo pour votre story.') }
      ({ photo, caption } = await uploadStoryFile(deps, site.id, file, typeof body.caption === 'string' ? body.caption : ''))
    } else {
      const input = CreateStory.parse(await c.req.json().catch(() => ({})))
      caption = input.caption; photo = await cloneStoryPhoto(deps, site.id, input.mediaId)
    }
    if (!photo) throw new ApiError(500, 'STORY_UPLOAD_FAILED', 'La photo n’a pas pu être enregistrée.')
    return c.json({ story: await publishStory(deps, site, viewer!, photo, caption) }, 201)
  })
  router.get(`${base}/:storyId/media`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), id = StoryId.parse(c.req.param('storyId'))
    const doc = await deps.documents.documents(site.id, 'story').findOne(id, { status: 'published' })
    const mediaId = doc ? mediaReferenceId(doc.data.media) : null, expiresAt = String(doc?.data['expires-at'] ?? doc?.data.expiresAt ?? '')
    if (!doc || !mediaId || !Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now() ||
      !verifyStoryMediaSignature(deps.secret, site.id, doc.id, mediaId, expiresAt, c.req.query('sig') ?? '')) throw missing()
    const media = await deps.media?.findById(mediaId)
    if (!media || media.siteId !== site.id || !isStoryRasterMime(media.mimeType)) throw missing()
    if (!deps.storage) throw new ApiError(503, 'STORY_MEDIA_UNAVAILABLE', 'Le média de cette story est momentanément indisponible.')
    const bytes = await deps.storage.get(media.storageKey)
    return c.body(bytes as never, 200, { 'content-type': media.mimeType, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  })
  router.post(`${base}/:storyId/seen`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const id = StoryId.parse(c.req.param('storyId')), doc = await ctx.document(site.id, 'story', id), authors = await storyAuthors(deps, site.id, viewer!)
    if (!await storyItem(deps, site.slug, site.id, viewer!.id, doc, authors, new Set())) throw missing()
    await views.markSeen(site.id, doc.id, viewer!.id)
    return c.json({ storyId: doc.id, seenByMe: true })
  })
  router.delete(`${base}/:storyId`, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, true)
    const id = StoryId.parse(c.req.param('storyId')), doc = await deps.documents.documents(site.id, 'story').findOne(id, { status: 'published' })
    if (!doc || (doc.data['owner-id'] ?? doc.data.ownerId) !== viewer!.id) throw missing()
    await deps.documents.documents(site.id, 'story').delete(doc.id, { type: 'user', id: viewer!.id, scopes: ['content:write'], allowedSiteIds: [site.id] })
    return c.json({ deleted: true, storyId: doc.id })
  })
}
