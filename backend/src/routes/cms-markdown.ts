import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { summarizePublicDoc } from '../cms/documents/public-doc-summary.js'
import { mergeHashtags } from '../cms/events/tag-extractor.js'

const plain = (value: any): string => typeof value === 'string' ? value : Array.isArray(value) ? value.map(plain).join('') : value && typeof value === 'object' ? typeof value.text === 'string' ? value.text : plain(value.nodes ?? value.content ?? value.children ?? '') : ''
function markdown(value: unknown): string {
  if (typeof value === 'string') return value
  const tree = value as any, blocks = Array.isArray(tree?.nodes) ? tree.nodes : Array.isArray(tree?.content) ? tree.content : []
  if (!blocks.length) return plain(value)
  return blocks.map((node: any) => {
    const text = plain(node.nodes ?? node.content ?? node.children ?? node), type = String(node.type ?? '')
    if (type === 'heading' || /^heading_[1-6]$/.test(type)) { const level = Number(node.level ?? node.attrs?.level ?? type.slice(-1)) || 1; return `${'#'.repeat(Math.min(6, level))} ${text}` }
    if (type === 'code_block' || type === 'code') return `\`\`\`\n${text}\n\`\`\``
    if (type === 'list' || type.includes('list')) return (node.nodes ?? node.content ?? node.children ?? []).map((item: any, i: number) => `${type.includes('ordered') ? `${i + 1}.` : '-'} ${plain(item.nodes ?? item.content ?? item.children ?? item)}`).join('\n')
    return text
  }).filter(Boolean).join('\n\n')
}
const yaml = (value: string): string => JSON.stringify(value)
export function createCmsMarkdownRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/markdown/:entityUid/:slug', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const entityUid = c.req.param('entityUid'), schema = await deps.registry.getSchema(site.id), entity = schema.entityTypes.find((item) => item.uid === entityUid)
    if (!entity) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Type de contenu introuvable.')
    const result = await deps.service.documents(site.id, entityUid).findMany({ status: 'published', limit: 100_000 })
    const raw = result.items.find((item) => item.status === 'published' && item.slug?.toLowerCase() === c.req.param('slug').toLowerCase())
    if (!raw) throw new ApiError(404, 'DOC_NOT_FOUND', 'Document introuvable.')
    const doc = summarizePublicDoc(raw, entity), tags = mergeHashtags(doc.data), data = doc.data
    const body = markdown(data.body ?? data.content ?? data.markdown ?? data.summary ?? '')
    const front = [`---`, `title: ${yaml(doc.title)}`, `slug: ${yaml(doc.slug)}`, `entity: ${yaml(entity.uid)}`]
    if (doc.author) front.push(`author: ${yaml(doc.author)}`)
    if (tags.length) front.push(`tags: [${tags.map(yaml).join(', ')}]`)
    const filename = String(doc.slug).replace(/[^a-zA-Z0-9_.-]/g, '-')
    return c.body(`${front.join('\n')}\n---\n\n# ${doc.title}\n\n${body}\n`, 200, { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': `attachment; filename="${filename}.md"` })
  })
  return router
}
