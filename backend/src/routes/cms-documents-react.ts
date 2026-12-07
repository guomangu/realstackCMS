import { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../lib/errors.js'
import { allowAllAuthorizer } from '../cms/auth/authorizer.js'
import type { CmsDocumentsDeps } from './cms-documents.js'
const Body = z.object({ type: z.enum(['like', 'upvote', 'bookmark']).default('like'), delta: z.union([z.literal(1), z.literal(-1)]).default(1) })
export function createCmsDocumentsReactRouter(deps: CmsDocumentsDeps): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  router.post('/api/v1/cms/:siteSlug/:entityUid/:docId/react', async (c) => {
    const actor = await auth.authorize(c, 'content:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const api = deps.service.documents(site.id, c.req.param('entityUid')), id = c.req.param('docId')
    const doc = await api.findOne(id, { status: 'all' })
    if (!doc) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'Document introuvable.')
    const { type, delta } = Body.parse(await c.req.json().catch(() => ({})))
    const reactions = { ...((doc.data.reactions && typeof doc.data.reactions === 'object' ? doc.data.reactions : {}) as Record<string, number>) }
    reactions[type] = Math.max(0, count(reactions[type]) + delta)
    const likes = Math.max(0, count(doc.data.likes) + (type === 'like' ? delta : 0))
    await api.update(doc.id, { data: { ...doc.data, likes, reactions } }, actor)
    await deps.tagCache?.invalidateTags([`site:${site.id}`, `doc:${doc.id}`])
    await deps.events?.emit({ type: 'document.reacted', siteId: site.id, documentId: doc.id, entityUid: doc.entityUid, payload: { type, delta, likes, reactions } })
    return c.json({ ok: true, id: doc.id, type, likes, reactions })
  })
  return router
}
function count(value: unknown): number { const n = Number(value ?? 0); return Number.isFinite(n) ? n : 0 }
