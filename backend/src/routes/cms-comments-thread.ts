import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { slugifyHandle, summarizePublicDoc } from '../cms/documents/public-doc-summary.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'

export function createCmsCommentsThreadRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/comments', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const schema = await deps.registry.getSchema(site.id), entityUid = c.req.query('entity') || 'comment'
    const entity = schema.entityTypes.find((item) => item.uid === entityUid)
    if (!entity) return c.json({ siteSlug: site.slug, items: [] })
    const postSlug = c.req.query('postSlug'), result = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
    const nodes = new Map<string, any>(), children = new Map<string, string[]>()
    for (const raw of result.items) {
      if (raw.status !== 'published') continue
      const summary = summarizePublicDoc(raw, entity), data = summary.data
      const linkedPostSlug = data.postSlug ?? data['post-slug']
      if (postSlug && linkedPostSlug !== postSlug) continue
      const rawParent = redactPublicDocument(raw, entity).data.parentId
      const id = String(summary.id), parentId = typeof rawParent === 'string' && rawParent.trim() ? rawParent.trim() : null
      nodes.set(id, { id: summary.id, postSlug: linkedPostSlug ?? null, parentId, author: summary.author ?? 'Visiteur', handle: summary.author ? slugifyHandle(summary.author) : null, body: String(data.body ?? data.comment ?? data.text ?? ''), likes: summary.likes, createdAt: summary.createdAt, replies: [] })
      if (parentId) children.set(parentId, [...(children.get(parentId) ?? []), id])
    }
    const visited = new Set<string>()
    const expanded = new Set<string>()
    const flatten = (id: string, out: any[]): void => {
      if (expanded.has(id)) return
      expanded.add(id)
      for (const child of children.get(id) ?? []) {
        const node = build(child, 3)
        if (node) out.push(node)
        flatten(child, out)
      }
    }
    const build = (id: string, depth: number): any => {
      if (visited.has(id)) return null
      visited.add(id)
      const node = nodes.get(id)
      if (depth === 1) node.replies = (children.get(id) ?? []).map((child) => build(child, 2)).filter(Boolean)
      if (depth === 2) for (const child of children.get(id) ?? []) { const reply = build(child, 3); if (reply) node.replies.push(reply); flatten(child, node.replies) }
      return node
    }
    const roots: any[] = []
    for (const [id, node] of nodes) if (!node.parentId || !nodes.has(node.parentId)) { const root = build(id, 1); if (root) roots.push(root) }
    for (const id of nodes.keys()) { const root = build(id, 1); if (root) roots.push(root) }
    return c.json({ siteSlug: site.slug, items: roots })
  })
  return router
}
