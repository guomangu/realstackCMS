import type { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { FormStore } from '../cms/plugins/builtin/forms/forms-store.js'

export function registerCmsFormsDirectoryRoutes(router: Hono, deps: { sites: SiteStore; store: FormStore }): void {
  router.get('/api/v1/render/:siteSlug/forms', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const items = (await deps.store.listForms(site.id)).filter((form) => form.status === 'published').map((form) => ({
      uid: form.uid, name: form.name, description: (form as typeof form & { description?: string }).description ?? '',
      entityUid: form.entityUid ?? null, fieldCount: Array.isArray(form.fields) ? form.fields.length : 0,
      stepsCount: Array.isArray(form.steps) ? form.steps.length : 0,
    }))
    return c.json({ siteSlug: site.slug, siteName: site.name, items })
  })
}
