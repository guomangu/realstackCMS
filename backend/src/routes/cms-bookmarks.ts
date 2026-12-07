import { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../lib/errors.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { BookmarkStore } from '../cms/events/bookmark-store.js'
import { verifyEndUserJwt } from '../cms/auth/end-user-jwt.js'

export interface BookmarkRouteDeps { sites: SiteStore; store: BookmarkStore; endUserSecret: string }
export function createCmsBookmarksRouter(deps: BookmarkRouteDeps): Hono {
  const router = new Hono(), siteOf = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site }
  const userId = (c: { req: { header: (key: string) => string | undefined } }, siteId: string) => {
    const bearer = c.req.header('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1] ?? '', claims = verifyEndUserJwt(bearer, deps.endUserSecret, siteId)
    if (!claims) throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication required.')
    return claims.sub
  }
  router.get('/api/v1/public/:siteSlug/bookmarks', async (c) => { const site = await siteOf(c.req.param('siteSlug')), user = userId(c, site.id); return c.json({ items: await deps.store.listByUser(site.id, user) }) })
  router.post('/api/v1/public/:siteSlug/bookmarks', async (c) => { const site = await siteOf(c.req.param('siteSlug')), user = userId(c, site.id), input = z.object({ entityUid: z.string().min(1).max(80), documentId: z.string().min(1).max(120), slug: z.string().optional(), title: z.string().optional() }).parse(await c.req.json()); return c.json({ item: await deps.store.save(site.id, user, input), saved: true }, 201) })
  router.delete('/api/v1/public/:siteSlug/bookmarks/:entityUid/:documentId', async (c) => { const site = await siteOf(c.req.param('siteSlug')), user = userId(c, site.id); await deps.store.remove(site.id, user, c.req.param('entityUid'), c.req.param('documentId')); return c.json({ deleted: true }) })
  return router
}
