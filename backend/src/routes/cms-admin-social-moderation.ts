import { Hono, type Context } from 'hono'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { AdminCommentPatch, ModerationStatus } from './cms-public-social-helpers.js'
import { ApiError } from '../lib/errors.js'

export function mountAdminSocialModerationRoutes(router: Hono, deps: PublicSocialInteractionDeps): void {
  const base = '/api/v1/admin/sites/:siteSlug/social/comments'
  const authorize = async (c: Context) => {
    if (!deps.authorizer) throw new ApiError(401, 'AUTH_REQUIRED', 'Authentification requise.')
    return deps.authorizer.authorize(c, 'site:write')
  }
  router.get(base, async (c) => {
    await authorize(c)
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const status = ModerationStatus.parse(c.req.query('status') ?? 'pending') as Parameters<typeof deps.store.listCommentsForModeration>[1]
    const requested = Number(c.req.query('limit') ?? 50), limit = Number.isFinite(requested) ? Math.min(100, Math.max(1, Math.floor(requested))) : 50
    return c.json({ items: await deps.store.listCommentsForModeration(site.id, status, limit) })
  })
  router.patch(`${base}/:id`, async (c) => {
    const actor = await authorize(c), site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const patch = AdminCommentPatch.parse(await c.req.json().catch(() => ({})))
    const comment = await deps.store.moderateComment(site.id, c.req.param('id'), patch.status, actor.id)
    if (!comment) throw new ApiError(404, 'COMMENT_NOT_FOUND', 'Commentaire introuvable.')
    return c.json({ comment })
  })
}
