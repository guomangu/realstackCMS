import { Hono, type Context } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { CmsDocumentsDeps } from './cms-documents.js'
import { ApiError } from '../lib/errors.js'

const Body = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) })
export function createCmsDocumentsBulkRouter(deps: CmsDocumentsDeps & { authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const action = (name: 'publish' | 'unpublish' | 'delete') => async (c: Context) => {
    const actor = await auth.authorize(c, name === 'publish' ? 'content:publish' : 'content:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug')!)
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const docs = deps.service.documents(site.id, c.req.param('entityUid')!), { ids } = Body.parse(await c.req.json())
    const items = await Promise.all([...new Set(ids)].map(async (id) => name === 'publish' ? docs.publish(id, {}, actor) : name === 'unpublish' ? docs.unpublish(id, actor) : docs.delete(id, actor)))
    return c.json({ items, total: items.length })
  }
  for (const name of ['publish', 'unpublish', 'delete'] as const) router.post(`/api/v1/cms/:siteSlug/:entityUid/bulk/${name}`, action(name))
  return router
}
