import type { Hono } from 'hono'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { SiteStore } from '../../../admin/site-store.js'
import type { FormStore } from './forms-store.js'

type Deps = { store: FormStore; sites: SiteStore }
type SiteLookup = (c: { req: { param: (key: string) => string } }) => Promise<{ id: string; slug: string }>
export function registerGlobalSubmissionsRoute(router: Hono, deps: Deps, auth: Authorizer, siteOf: SiteLookup): void {
  router.get('/api/v1/admin/sites/:siteSlug/submissions', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await siteOf(c), status = c.req.query('moderationStatus'), query = c.req.query('q')?.toLowerCase(), formUid = c.req.query('formUid')
    const limit = Math.max(1, Math.min(200, Number(c.req.query('limit') ?? 100) || 100))
    const forms = await deps.store.listForms(site.id), names = new Map(forms.map((form) => [form.id, { formUid: form.uid, formName: form.name }]))
    const all = await deps.store.listSubmissions(site.id, undefined, 500)
    const filtered = all.filter((item) => {
      const meta = names.get(item.formId), searchable = `${item.id} ${meta?.formUid ?? ''} ${meta?.formName ?? ''} ${item.moderationStatus} ${JSON.stringify(item.data)}`.toLowerCase()
      return item.siteId === site.id && (!status || item.moderationStatus === status) && (!formUid || meta?.formUid === formUid) && (!query || searchable.includes(query))
    })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    const items = filtered.slice(0, limit).map((item) => ({ ...item, ...names.get(item.formId) }))
    return c.json({ total: filtered.length, items })
  })
}
