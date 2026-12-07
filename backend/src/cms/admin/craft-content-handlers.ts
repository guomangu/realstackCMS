import { z } from 'zod'
import type { Context } from 'hono'
import type { ActorContext } from '../auth/authorizer.js'
import { ApiError } from '../../lib/errors.js'
import { getCraftDocumentId, getCraftSite } from './craft-route-context.js'

export function craftContentHandlers(deps: any) {
  return {
    viewsGet: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      return c.json({ items: await deps.craft.listViews(site.id, c.req.query('entityUid')) })
    },
    viewsPost: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      const input = z.object({ entityUid: z.string().min(1), name: z.string().min(1),
        config: z.record(z.string(), z.unknown()).default({}) }).parse(await c.req.json())
      return c.json(await deps.craft.createView({ ...input, siteId: site.id }), 201)
    },
    viewsDelete: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      if (!await deps.craft.deleteView(site.id, c.req.param('viewId') ?? '')) {
        throw new ApiError(404, 'INDEX_VIEW_NOT_FOUND', 'Not found')
      }
      return c.json({ deleted: true })
    },
    draftGet: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      return c.json({ items: await deps.craft.listDrafts(site.id, getCraftDocumentId(c)) })
    },
    draftPut: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      const input = z.object({ name: z.string().default('Autosave'),
        content: z.record(z.string(), z.unknown()), notes: z.string().max(2000).default(''),
        isAutosave: z.boolean().default(true) }).parse(await c.req.json())
      return c.json(await deps.craft.saveDraft({ ...input, siteId: site.id,
        documentId: getCraftDocumentId(c) }), 201)
    },
    revisionGet: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      return c.json({ items: await deps.craft.listRevisions(site.id, getCraftDocumentId(c)) })
    },
    revisionRestore: async (c: Context, actor: ActorContext) => {
      const site = await getCraftSite(deps, c), id = getCraftDocumentId(c)
      const revision = await deps.craft.restoreRevision(site.id, id, c.req.param('revisionId') ?? '')
      if (!revision) throw new ApiError(404, 'REVISION_NOT_FOUND', 'Not found')
      if (!revision.entityUid || !revision.version) {
        throw new ApiError(400, 'REVISION_INVALID', 'Revision cannot be restored')
      }
      const restored = await deps.cms.documents.documents(site.id, revision.entityUid)
        .rollbackRevision(id, revision.version, actor)
      return c.json({ restored: true, revision: restored })
    },
    presenceGet: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      return c.json({ items: await deps.craft.listPresence(site.id, getCraftDocumentId(c)) })
    },
    presencePost: async (c: Context, actor: ActorContext) => {
      const site = await getCraftSite(deps, c)
      const input = z.object({ userId: z.string().optional(), name: z.string().optional(),
        color: z.string().optional() }).parse(await c.req.json().catch(() => ({})))
      return c.json(await deps.craft.heartbeat({ ...input, userId: input.userId ?? actor.id,
        siteId: site.id, documentId: getCraftDocumentId(c) }))
    },
  }
}
