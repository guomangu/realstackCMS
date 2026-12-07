import type { Hono } from 'hono'
import { ApiError } from '../../../../lib/errors.js'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { SiteStore } from '../../../admin/site-store.js'
import type { FormStore } from './forms-store.js'

type Deps = { store: FormStore; sites: SiteStore }
type SiteLookup = (c: { req: { param: (key: string) => string } }) => Promise<{ id: string; slug: string }>
export function registerFormsStatsRoute(router: Hono, deps: Deps, auth: Authorizer, siteOf: SiteLookup): void {
  router.get('/api/v1/admin/sites/:siteSlug/forms/:uid/stats', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await siteOf(c), form = await deps.store.findFormByUid(site.id, c.req.param('uid'))
    if (!form) throw new ApiError(404, 'FORM_NOT_FOUND', 'Formulaire introuvable.')
    const items = await deps.store.listSubmissions(site.id, form.id, 100000)
    const byModerationStatus = { draft: 0, pending: 0, published: 0, rejected: 0 }
    const numericFields: Record<string, { count: number; sum: number; avg: number; min: number; max: number }> = {}
    for (const field of form.fields) if (field.type === 'number' || field.type === 'computed') numericFields[field.name] = { count: 0, sum: 0, avg: 0, min: 0, max: 0 }
    for (const item of items) {
      const status = item.moderationStatus as keyof typeof byModerationStatus
      if (status in byModerationStatus) byModerationStatus[status]++
      for (const [name, stat] of Object.entries(numericFields)) {
        const value = item.data[name] ?? item.computed?.[name]
        if (typeof value !== 'number' || !Number.isFinite(value)) continue
        if (!stat.count) stat.min = stat.max = value
        else { stat.min = Math.min(stat.min, value); stat.max = Math.max(stat.max, value) }
        stat.count++; stat.sum += value; stat.avg = stat.sum / stat.count
      }
    }
    return c.json({ totalSubmissions: items.length, byModerationStatus, numericFields })
  })
}
