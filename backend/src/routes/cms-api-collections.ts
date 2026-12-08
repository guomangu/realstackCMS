import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { ApiCollectionService, CollectionRequest } from '../cms/api-collections/api-collection-service.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

const collectionInput = z.object({ name: z.string().trim().min(1), requests: z.array(z.unknown()).optional(), environments: z.record(z.string(), z.record(z.string(), z.string())).optional() })
export function createApiCollectionsRouter(deps: { sites: SiteStore; collections: ApiCollectionService; authorizer?: Authorizer }): Hono {
  const r = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const site = async (slug: string) => {
    const value = await deps.sites.findBySlug(slug)
    if (!value) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return value
  }
  r.get('/api/v1/admin/sites/:siteSlug/api-collections', async (c) => {
    await auth.authorize(c, 'sites:read')
    const value = await site(c.req.param('siteSlug'))
    return c.json({ items: await deps.collections.list(value.id) })
  })
  r.post('/api/v1/admin/sites/:siteSlug/api-collections', async (c) => {
    await auth.authorize(c, 'sites:write')
    const value = await site(c.req.param('siteSlug')), input = collectionInput.parse(await c.req.json())
    const collection = await deps.collections.create(value.id, input.name)
    const updated = await deps.collections.update(value.id, collection.id, { ...(input.requests ? { requests: input.requests as CollectionRequest[] } : {}), ...(input.environments ? { environments: input.environments } : {}) })
    return c.json(updated, 201)
  })
  r.put('/api/v1/admin/sites/:siteSlug/api-collections/:id', async (c) => {
    await auth.authorize(c, 'sites:write')
    const value = await site(c.req.param('siteSlug')), input = collectionInput.partial().parse(await c.req.json())
    const patch = { ...(input.name !== undefined ? { name: input.name } : {}), ...(input.requests ? { requests: input.requests as CollectionRequest[] } : {}), ...(input.environments ? { environments: input.environments } : {}) }
    try { return c.json(await deps.collections.update(value.id, c.req.param('id'), patch)) }
    catch { throw new ApiError(404, 'COLLECTION_NOT_FOUND', 'Collection introuvable.') }
  })
  r.delete('/api/v1/admin/sites/:siteSlug/api-collections/:id', async (c) => {
    await auth.authorize(c, 'sites:write')
    const value = await site(c.req.param('siteSlug'))
    if (!await deps.collections.remove(value.id, c.req.param('id'))) throw new ApiError(404, 'COLLECTION_NOT_FOUND', 'Collection introuvable.')
    return c.json({ deleted: true })
  })
  return r
}
