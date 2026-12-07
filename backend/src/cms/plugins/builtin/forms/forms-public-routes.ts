import type { Hono } from 'hono'
import { ApiError } from '../../../../lib/errors.js'
import type { SiteStore } from '../../../admin/site-store.js'
import type { FormStore } from './forms-store.js'
import { verifyEndUserJwt } from '../../../auth/end-user-jwt.js'
import { registerCmsFormsDirectoryRoutes } from '../../../../routes/cms-forms-directory.js'
export function registerFormsPublicRoutes(router: Hono, deps: { sites: SiteStore; store: FormStore; endUserSecret?: string }): void {
  registerCmsFormsDirectoryRoutes(router, deps)
  const siteOf = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site }
  router.get('/api/v1/forms/:siteSlug/:formUid', async (c) => {
    const site = await siteOf(c.req.param('siteSlug')), form = await deps.store.findFormByUid(site.id, c.req.param('formUid'))
    if (!form || form.status !== 'published') throw new ApiError(404, 'FORM_NOT_FOUND', 'Formulaire introuvable.')
    const { contentMapping: _hidden, ...safe } = form
    return c.json(safe)
  })
  router.get('/api/v1/public/:siteSlug/submissions', async (c) => {
    const site = await siteOf(c.req.param('siteSlug')), raw = c.req.header('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1] ?? ''
    const claims = deps.endUserSecret ? verifyEndUserJwt(raw, deps.endUserSecret, site.id) : null
    if (!claims) throw new ApiError(401, 'AUTH_REQUIRED', 'Authentication required.')
    return c.json({ items: await deps.store.listSubmissionsByOwner(site.id, claims.sub) })
  })
}
