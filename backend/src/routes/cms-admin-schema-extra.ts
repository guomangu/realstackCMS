import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { AdminSchemaDeps } from './cms-admin-schema.js'
import { ApiError } from '../lib/errors.js'

const Layouts = z.object({ listConfig: z.record(z.string(), z.unknown()).optional(), editConfig: z.record(z.string(), z.unknown()).optional(), mainField: z.string().nullable().optional(), groupId: z.string().uuid().nullable().optional() })
const SlugBody = z.object({ value: z.string().min(1), fieldName: z.string().optional() })
export function createAdminSchemaExtraRouter(deps: AdminSchemaDeps & { isSlugTaken?: (siteId: string, uid: string, slug: string) => Promise<boolean>; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  router.put('/api/v1/admin/sites/:siteSlug/entity-types/:uid/layouts', async (c) => {
    await auth.authorize(c, 'schema:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const entity = await deps.service.entities.findByUid(site.id, c.req.param('uid'))
    if (!entity) throw new ApiError(404, 'ENTITY_TYPE_NOT_FOUND', 'Entité introuvable.')
    return c.json(await deps.service.entities.update(entity.id, Layouts.parse(await c.req.json())))
  })
  router.post('/api/v1/admin/sites/:siteSlug/entity-types/:uid/generate-slug', async (c) => {
    await auth.authorize(c, 'schema:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const { value } = SlugBody.parse(await c.req.json())
    const base = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'
    let slug = base, n = 2
    while (await deps.isSlugTaken?.(site.id, c.req.param('uid'), slug)) slug = `${base}-${n++}`
    return c.json({ slug })
  })
  return router
}
