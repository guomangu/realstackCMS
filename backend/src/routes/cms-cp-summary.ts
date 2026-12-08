import { Hono } from 'hono'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

export interface CmsCpSummaryDeps {
  sites: SiteStore
  craft: unknown
  authorizer?: Authorizer
}

async function getCpSummary(craft: unknown, siteId: string): Promise<unknown> {
  const source = craft as { getCpSummary?: (id: string) => Promise<unknown> } | undefined
  if (!source?.getCpSummary) throw new ApiError(503, 'CP_SUMMARY_UNAVAILABLE', 'Craft summary unavailable.')
  return source.getCpSummary(siteId)
}

export function createCmsCpSummaryRouter(deps: CmsCpSummaryDeps): Hono {
  const router = new Hono()
  const auth = deps.authorizer ?? allowAllAuthorizer
  router.get('/api/v1/admin/sites/:siteSlug/cp-summary', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return c.json(await getCpSummary(deps.craft, site.id))
  })
  return router
}
