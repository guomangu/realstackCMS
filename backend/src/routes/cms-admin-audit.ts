import { Hono } from 'hono'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { AuditStore } from '../cms/auth/audit-service.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { ApiError } from '../lib/errors.js'

export function auditCsvCell(value: unknown): string {
  let text = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}
export function createAdminAuditRouter(deps: { sites: SiteStore; audit: AuditStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const read = async (c: { req: { param: (key: string) => string; query: (key: string) => string | undefined } }) => {
    await auth.authorize(c as never, 'audit:read')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const q = c.req.query.bind(c.req)
    return deps.audit.query(site.id, { action: q('action'), actorId: q('actorId'), resourceType: q('resourceType'), from: q('from') ? new Date(q('from')!) : undefined, to: q('to') ? new Date(q('to')!) : undefined, limit: Number(q('limit')) || 100, offset: Number(q('offset')) || 0 })
  }
  router.get('/api/v1/admin/sites/:siteSlug/audit-logs', async (c) => c.json(await read(c)))
  router.get('/api/v1/admin/sites/:siteSlug/audit-logs/export', async (c) => {
    const result = await read(c)
    if (c.req.query('format') === 'csv') {
      const rows = result.items.map((row) => [row.actorType, row.actorId, row.action, row.resourceType, row.resourceId, JSON.stringify(row.diffSummary ?? {})])
      return c.text(['actorType,actorId,action,resourceType,resourceId,diffSummary', ...rows.map((r) => r.map(auditCsvCell).join(','))].join('\r\n'), 200, { 'content-type': 'text/csv; charset=utf-8' })
    }
    return c.json(result)
  })
  return router
}
