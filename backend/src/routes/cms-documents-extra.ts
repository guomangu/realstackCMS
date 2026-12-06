import { Hono } from 'hono'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { CmsDocumentsDeps } from './cms-documents.js'
import { ApiError } from '../lib/errors.js'

export function createCmsDocumentsExtraRouter(deps: CmsDocumentsDeps & { authorizer?: Authorizer }): Hono {
  const router = new Hono()
  const auth = deps.authorizer ?? allowAllAuthorizer
  router.post('/api/v1/cms/:siteSlug/:entityUid/:id/unpublish', async (c) => {
    const actor = await auth.authorize(c, 'content:publish')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const result = await deps.service.documents(site.id, c.req.param('entityUid')).unpublish(c.req.param('id'), actor)
    return c.json(result)
  })
  router.post('/api/v1/cms/:siteSlug/:entityUid/:id/discard-draft', async (c) => {
    const actor = await auth.authorize(c, 'content:write'), site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return c.json(await deps.service.documents(site.id, c.req.param('entityUid')).discardDraft(c.req.param('id'), actor))
  })
  router.post('/api/v1/cms/:siteSlug/:entityUid/:id/clone', async (c) => {
    const actor = await auth.authorize(c, 'content:write'), site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return c.json(await deps.service.documents(site.id, c.req.param('entityUid')).clone(c.req.param('id'), actor), 201)
  })
  router.get('/api/v1/cms/:siteSlug/single/:entityUid', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const docs = deps.service.documents(site.id, c.req.param('entityUid'))
    if (await docs.kind() !== 'single') throw new ApiError(400, 'NOT_SINGLE_TYPE', 'Entité non single.')
    const page = await docs.findMany({ limit: 1, status: 'published' })
    if (!page.items[0]) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'Document introuvable.')
    return c.json(page.items[0])
  })
  router.put('/api/v1/cms/:siteSlug/single/:entityUid', async (c) => {
    const actor = await auth.authorize(c, 'content:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const docs = deps.service.documents(site.id, c.req.param('entityUid'))
    if (await docs.kind() !== 'single') throw new ApiError(400, 'NOT_SINGLE_TYPE', 'Entité non single.')
    const current = await docs.findMany({ limit: 1, status: 'all' })
    const body = await c.req.json().catch(() => ({}))
    return c.json(current.items[0] ? await docs.update(current.items[0].id, body, actor) : await docs.create(body, actor), current.items[0] ? 200 : 201)
  })
  router.delete('/api/v1/cms/:siteSlug/single/:entityUid', async (c) => {
    const actor = await auth.authorize(c, 'content:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const docs = deps.service.documents(site.id, c.req.param('entityUid'))
    if (await docs.kind() !== 'single') throw new ApiError(400, 'NOT_SINGLE_TYPE', 'Entité non single.')
    const current = await docs.findMany({ limit: 1, status: 'all' })
    if (!current.items[0]) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'Document introuvable.')
    return c.json(await docs.delete(current.items[0].id, actor))
  })
  return router
}
