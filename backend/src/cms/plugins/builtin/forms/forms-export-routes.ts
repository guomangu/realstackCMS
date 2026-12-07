import type { Hono } from 'hono'
import { ApiError } from '../../../../lib/errors.js'
import { csvCell } from '../../../../lib/csv.js'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { SiteStore } from '../../../admin/site-store.js'
import type { FormStore } from './forms-store.js'

type Deps = { store: FormStore; sites: SiteStore }
type SiteLookup = (c: { req: { param: (key: string) => string } }) => Promise<{ id: string; slug: string }>
export function registerFormsExportRoute(router: Hono, deps: Deps, auth: Authorizer, siteOf: SiteLookup): void {
  router.get('/api/v1/admin/sites/:siteSlug/forms/:uid/submissions/export', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await siteOf(c), uid = c.req.param('uid'), form = await deps.store.findFormByUid(site.id, uid)
    if (!form) throw new ApiError(404, 'FORM_NOT_FOUND', 'Formulaire introuvable.')
    const status = c.req.query('moderationStatus')
    const items = (await deps.store.listSubmissions(site.id, form.id, 10000)).filter((item) => !status || item.moderationStatus === status)
    if (c.req.query('format') === 'json') return c.json({ siteSlug: site.slug, formUid: uid, count: items.length, items }, 200, { 'content-disposition': `attachment; filename="${uid}-submissions.json"` })
    const columns = ['id', 'status', 'moderationStatus', 'targetDocumentId', 'createdAt', ...form.fields.map((field) => field.name)]
    const rows = items.map((item) => [item.id, item.status, item.moderationStatus, item.targetDocumentId, item.createdAt, ...form.fields.map((field) => item.data[field.name])])
    const body = [columns.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\r\n')
    return c.text(body, 200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${uid}-submissions.csv"` })
  })
}
