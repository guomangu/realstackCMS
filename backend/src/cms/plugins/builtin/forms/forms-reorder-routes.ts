import type { Hono } from 'hono'
import { ApiError } from '../../../../lib/errors.js'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { SiteStore } from '../../../admin/site-store.js'
import type { FormStore } from './forms-store.js'
import { z } from 'zod'

type Deps = { store: FormStore; sites: SiteStore }
type SiteLookup = (c: { req: { param: (key: string) => string } }) => Promise<{ id: string; slug: string }>
export function registerFormsReorderRoute(router: Hono, deps: Deps, auth: Authorizer, siteOf: SiteLookup): void {
  router.patch('/api/v1/admin/sites/:siteSlug/forms/:uid/reorder', async (c) => {
    await auth.authorize(c, 'site:write')
    const site = await siteOf(c), form = await deps.store.findFormByUid(site.id, c.req.param('uid'))
    if (!form) throw new ApiError(404, 'FORM_NOT_FOUND', 'Formulaire introuvable.')
    const bodySchema = z.object({ fieldNames: z.array(z.string().max(80)).optional(), fields: z.array(z.string().max(80)).optional(), stepIds: z.array(z.string().max(80)).optional(), steps: z.array(z.string().max(80)).optional() }).strict()
    const parsed = bodySchema.safeParse(await c.req.json().catch(() => ({})))
    if (!parsed.success) throw new ApiError(400, 'INVALID_REORDER', 'Ordre invalide.')
    const fieldNames = parsed.data.fieldNames ?? parsed.data.fields, stepIds = parsed.data.stepIds ?? parsed.data.steps
    const reorder = <T>(items: T[], keys: string[] | undefined, key: (item: T) => string): T[] => {
      if (!keys) return items
      const remaining = [...items], ordered: T[] = []
      for (const name of keys) { const i = remaining.findIndex((item) => key(item) === name); if (i >= 0) ordered.push(...remaining.splice(i, 1)) }
      return [...ordered, ...remaining]
    }
    const updated = await deps.store.upsertForm({ ...form,
      fields: reorder(form.fields, fieldNames, (field) => field.name),
      steps: reorder(form.steps ?? [], stepIds, (step: any) => String(step.id ?? step.stepId ?? '')),
    })
    return c.json(updated)
  })
}
