import { Hono } from 'hono'
import { allowAllAuthorizer, type Authorizer } from '../auth/authorizer.js'
import { craftHandlers } from './craft-routes-handlers.js'

export function createCraftAdminRouter(deps: any & { authorizer?: Authorizer }) {
  const router = new Hono()
  const auth = deps.authorizer ?? allowAllAuthorizer
  const handlers = craftHandlers(deps)
  const base = '/api/v1/admin/sites/:siteSlug/craft'
  const read = (scope: string, handler: (c: any) => Promise<Response>) =>
    async (c: any) => { await auth.authorize(c, scope); return handler(c) }
  const write = (scope: string, handler: (c: any) => Promise<Response>) =>
    async (c: any) => { await auth.authorize(c, scope); return handler(c) }

  router.get(`${base}/views`, read('sites:read', handlers.viewsGet))
  router.post(`${base}/views`, write('sites:write', handlers.viewsPost))
  router.delete(`${base}/views/:viewId`, write('sites:write', handlers.viewsDelete))
  router.get(`${base}/documents/:id/draft`, read('sites:read', handlers.draftGet))
  router.put(`${base}/documents/:id/draft`, write('sites:write', handlers.draftPut))
  router.get(`${base}/documents/:id/revisions`, read('sites:read', handlers.revisionGet))
  router.post(`${base}/documents/:id/revisions/:revisionId/restore`, async (c) =>
    handlers.revisionRestore(c, await auth.authorize(c, 'sites:write')))
  router.get(`${base}/documents/:id/presence`, read('sites:read', handlers.presenceGet))
  router.post(`${base}/documents/:id/presence`, async (c) =>
    handlers.presencePost(c, await auth.authorize(c, 'sites:write')))
  router.get(`${base}/entities/:uid/layout`, read('sites:read', handlers.layoutGet))
  router.put(`${base}/entities/:uid/layout`, write('sites:write', handlers.layoutPut))
  router.get(`${base}/reusable-fields`, read('sites:read', handlers.reusableGet))
  router.post(`${base}/reusable-fields`, write('sites:write', handlers.reusablePost))
  router.delete(`${base}/reusable-fields/:fieldId`, write('sites:write', handlers.reusableDelete))
  router.patch(`${base}/media/:id`, write('media:write', handlers.mediaPatch))
  router.put(`${base}/media/:id`, write('media:write', handlers.mediaPatch))
  router.post(`${base}/media/:id/replace`, write('media:write', handlers.mediaReplace))
  return router
}
