import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { TransferBundle, TransferDeps, TransferStage } from '../cms/transfer/transfer-service.js'
import { exportSite, importSite } from '../cms/transfer/transfer-service.js'
import { ApiError } from '../lib/errors.js'
import { cloneSite } from '../cms/transfer/site-clone.js'

const stages = z.array(z.enum(['schemas', 'content', 'media', 'config'])).optional()
export function createAdminTransferRouter(deps: TransferDeps & { sites: SiteStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const sid = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site.id }
  const base = '/api/v1/admin/sites/:siteSlug/transfer'
  router.post(`${base}/export`, async (c) => { await auth.authorize(c, 'site:read'); const b = z.object({ only: stages, exclude: stages }).parse(await c.req.json().catch(() => ({}))); return c.json(await exportSite(deps, await sid(c.req.param('siteSlug')), b as { only?: TransferStage[]; exclude?: TransferStage[] })) })
  router.post(`${base}/import`, async (c) => { await auth.authorize(c, 'site:write'); const b = z.object({ bundle: z.unknown(), dryRun: z.boolean().default(false), strategy: z.enum(['merge', 'restore', 'skip']).default('merge') }).parse(await c.req.json()); return c.json(await importSite(deps, await sid(c.req.param('siteSlug')), b.bundle as TransferBundle, b)) })
  router.post('/api/v1/admin/sites/:siteSlug/clone', async (c) => { await auth.authorize(c, 'site:write'); const src = await sid(c.req.param('siteSlug')); const body = z.object({ slug: z.string(), name: z.string().optional(), includeContent: z.boolean().optional() }).parse(await c.req.json()); return c.json(await cloneSite(deps, src, body), 201) })
  return router
}
