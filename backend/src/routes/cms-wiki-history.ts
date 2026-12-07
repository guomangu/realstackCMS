import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { SiteStore } from '../cms/admin/site-store.js'

type Revision = { id: string; version: number; status: string; changeSummary: string | null; createdAt: string; data?: Record<string, unknown> }
type WikiDocs = { findOne: (slug: string, opts: { status: 'published' }) => Promise<{ id: string; slug: string | null; version: number } | null>; listRevisions: (id: string, limit?: number) => Promise<Revision[]> }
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
    const raw = (await docs.listRevisions(doc.id, 200)).filter((revision) => revision.status === 'published').sort((a, b) => b.version - a.version)
    const revisions = raw.map((revision, index) => ({ id: revision.id, version: revision.version, summary: revision.changeSummary, status: revision.status, createdAt: revision.createdAt, ...(c.req.query('includeDiff') === '1' ? { diff: diffSnapshots(revision.data ?? {}, raw[index + 1]?.data ?? {}) } : {}) }))
    return c.json({ siteSlug: site.slug, entityUid, slug: doc.slug ?? slug, currentVersion: doc.version, revisions })
  })
  return router
}
const privateKey = (key: string) => /email|password|token|secret/i.test(key)
function safeValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[truncated]'
  if (typeof value === 'string') return value.slice(0, 120)
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => safeValue(item, depth + 1))
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([key]) => !privateKey(key)).slice(0, 40).map(([key, item]) => [key, safeValue(item, depth + 1)]))
  return value
}
function diffSnapshots(current: Record<string, unknown>, previous: Record<string, unknown>) {
  const keys = [...new Set([...Object.keys(current), ...Object.keys(previous)])].filter((key) => !privateKey(key)).sort(), changedFields: string[] = [], preview: Record<string, { before?: string; after?: string }> = {}
  for (const key of keys) {
    const before = safeValue(previous[key]), after = safeValue(current[key])
    if (JSON.stringify(before) === JSON.stringify(after)) continue
    changedFields.push(key); preview[key] = { ...(key in previous ? { before: snippet(before) } : {}), ...(key in current ? { after: snippet(after) } : {}) }
  }
  return { changedFields, preview }
}
const snippet = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value ?? '')).slice(0, 120)
