import type { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../lib/errors.js'
import { slugifyHandle } from '../cms/documents/public-doc-summary.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'
import { hydratePublicMedia } from '../cms/documents/public-media-hydration.js'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { createSocialInteractionContext } from './cms-public-social-helpers.js'

const limitQuery = z.coerce.number().int().min(1).max(100).default(20)

export function mountPublicSocialFollowingRoutes(router: Hono, deps: PublicSocialInteractionDeps): void {
  const ctx = createSocialInteractionContext(deps)
  router.get('/api/v1/public/:siteSlug/social/following/:entityUid', async (c) => {
    const site = await ctx.site(c.req.param('siteSlug'))
    const viewer = await ctx.viewer(c, site.id, true)
    const entityUid = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/).parse(c.req.param('entityUid'))
    if (entityUid === 'story') throw new ApiError(409, 'FOLLOWING_NOT_CONFIGURED', 'Stories ne sont pas une collection Following.')
    const entity = await deps.registry.entity(site.id, entityUid)
    if (!entity.fields.some((field) => field.name === 'author')) {
      throw new ApiError(409, 'FOLLOWING_NOT_CONFIGURED', 'Cette collection ne définit pas de champ auteur.')
    }
    const followedIds = new Set(await deps.store.listFollowing(site.id, viewer!.id))
    if (!followedIds.size) return c.json({ items: [] })
    const users = (await deps.users.listUsers(site.id)).filter((user) => followedIds.has(user.id) && user.confirmed && !user.blocked && user.username)
    const handles = new Set(users.map((user) => slugifyHandle(user.username!)).filter(Boolean))
    const authorValues = [...new Set(users.flatMap((user) => [user.username!, slugifyHandle(user.username!) ]))]
    if (!authorValues.length) return c.json({ items: [] })
    const limit = limitQuery.parse(c.req.query('limit') ?? 20)
    const page = await deps.documents.documents(site.id, entityUid).findMany({ status: 'published', sort: ['publishedAt:desc', 'createdAt:desc'], limit, filters: { author: { $in: authorValues } } })
    const matching = page.items.filter((doc) => typeof doc.data.author === 'string' && handles.has(slugifyHandle(doc.data.author)))
      .sort((a, b) => Date.parse(b.publishedAt ?? b.createdAt) - Date.parse(a.publishedAt ?? a.createdAt) || Date.parse(b.createdAt) - Date.parse(a.createdAt))
    const items = await Promise.all(matching.map((doc) => hydratePublicMedia(redactPublicDocument(doc, entity), site.id, deps.media)))
    return c.json({ items })
  })
}
