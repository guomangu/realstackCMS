import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

export interface ProjectConfigDeps {
  sites: SiteStore
  config: {
    snapshot(siteId: string): Promise<unknown>
    diff(siteId: string, config: Record<string, unknown>): Promise<unknown>
    apply(siteId: string, config: Record<string, unknown>): Promise<unknown>
  }
  authorizer?: Authorizer
}

const Input = z.object({ config: z.record(z.string(), z.unknown()) }).strict()
export function createProjectConfigRouter(deps: ProjectConfigDeps): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const siteId = async (slug: string) => {
    const site = await deps.sites.findBySlug(slug)
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return site.id
  }
  const base = '/api/v1/admin/sites/:siteSlug/project-config'
  router.get(base, async (c) => {
    await auth.authorize(c, 'sites:read')
    return c.json({ snapshot: await deps.config.snapshot(await siteId(c.req.param('siteSlug'))) })
  })
  router.post(`${base}/diff`, async (c) => {
    await auth.authorize(c, 'sites:read')
    const input = Input.parse(await c.req.json())
    return c.json({ diff: await deps.config.diff(await siteId(c.req.param('siteSlug')), input.config) })
  })
  router.post(`${base}/apply`, async (c) => {
    await auth.authorize(c, 'sites:write')
    const input = Input.parse(await c.req.json())
    return c.json({ applied: await deps.config.apply(await siteId(c.req.param('siteSlug')), input.config) })
  })
  return router
}
