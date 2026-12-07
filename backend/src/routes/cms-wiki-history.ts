import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { SiteStore } from '../cms/admin/site-store.js'

type WikiDocs = { findOne: (slug: string, opts: { status: 'published' }) => Promise<{ id: string; slug: string | null; version: number } | null>; listRevisions: (id: string, limit?: number) => Promise<Array<{ id: string; version: number; status: string; changeSummary: string | null; createdAt: string }>> }
export interface WikiHistoryDeps { sites: Pick<SiteStore, 'findBySlug'>; service: { documents: (siteId: string, entityUid: string) => WikiDocs } }
export function createWikiHistoryRouter(deps: WikiHistoryDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/wiki-history/:slug', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const entityUid = c.req.query('entity') || 'wiki-page'
    const docs = deps.service.documents(site.id, entityUid), slug = c.req.param('slug')
    const doc = await docs.findOne(slug, { status: 'published' })
    if (!doc) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'Document publié introuvable.')
    const revisions = (await docs.listRevisions(doc.id, 200)).filter((revision) => revision.status === 'published').map((revision) => ({ id: revision.id, version: revision.version, summary: revision.changeSummary, status: revision.status, createdAt: revision.createdAt }))
    return c.json({ siteSlug: site.slug, entityUid, slug: doc.slug ?? slug, currentVersion: doc.version, revisions })
  })
  return router
}
