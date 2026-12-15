import type { MiddlewareHandler } from 'hono'
import type { SiteStore } from '../admin/site-store.js'
import { ApiError } from '../../lib/errors.js'

export function createPublishedSiteGate(sites?: Pick<SiteStore, 'findBySlug'>): MiddlewareHandler {
  return async (c, next) => {
    const site = await sites?.findBySlug(c.req.param('siteSlug') ?? '')
    if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    await next()
  }
}
