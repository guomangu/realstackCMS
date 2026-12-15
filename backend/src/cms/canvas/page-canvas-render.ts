import type { CanvasStore } from './canvas-store.js'
import { evaluateCanvasTree, type CanvasContext } from './canvas-evaluator.js'
import type { CanvasNode, ResolvedCanvasNode } from './canvas.types.js'
import type { DocumentServiceApi } from '../documents/document-service.js'
import type { ViewStore } from '../views/view-repo.js'
import { executePublicView } from '../views/public-view-executor.js'
import type { SchemaRegistry } from '../registry/schema-registry.js'
import type { MediaStore } from '../media/media-repo.js'
import { hydratePublicMedia, isExpiredStory } from '../documents/public-media-hydration.js'
export interface CanvasPageRender { resolvedTree: ResolvedCanvasNode[]; globalRegions: { header: ResolvedCanvasNode[][]; footer: ResolvedCanvasNode[][]; announcement: ResolvedCanvasNode[][]; sidebar: ResolvedCanvasNode[][]; all: ResolvedCanvasNode[][] }; breadcrumbs: { label: string; path: string }[] }
const matchesPath = (path: string, rule: string) => rule === '*' || (rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : rule === '/' ? path === '/' : path === rule || path.startsWith(`${rule.replace(/\/$/, '')}/`))
export async function renderPageCanvas(input: { store: CanvasStore; siteId: string; siteSlug?: string; tree?: CanvasNode[]; path: string; routeParams: Record<string, string>; entity?: Record<string, unknown> | null; views: ViewStore; registry?: SchemaRegistry; docs: (uid: string) => DocumentServiceApi; media?: Pick<MediaStore, 'findById'> }): Promise<CanvasPageRender> {
  const doc = input.entity && !(input.entity.entityUid === 'story' && isExpiredStory(input.entity, Date.now(), 'story')) ? input.entity : null
  const routeEntity: Record<string, unknown> | undefined = doc ? { ...((doc.data as Record<string, unknown> | undefined) ?? {}), ...doc, id: doc.id, slug: doc.slug, url: String(doc.url ?? `/${String(doc.entityUid ?? '')}/${String(doc.slug ?? doc.id ?? '')}`) } : undefined
  const enrich = async (uid: string, rows: any[]) => {
    const pattern = input.registry ? (await input.registry.entity(input.siteId, uid)).pathPattern : null
    const visible = rows.filter((row) => uid !== 'story' || !isExpiredStory(row, Date.now(), uid))
    const hydrated = await Promise.all(visible.map((row) => hydratePublicMedia(row, input.siteId, input.media, uid)))
    return hydrated.map((d) => { const slug = String(d.slug ?? d.id); return { ...d, ...(d.data as Record<string, unknown>), data: d.data, url: pattern ? pattern.replace(':slug', slug) : `/${uid}/${slug}` } })
  }
  const query = async (props: Record<string, unknown>, ctx: Record<string, unknown>) => {
    const viewUid = String(props.viewUid ?? props.view ?? ''), uid = String(props.entityUid ?? props.entity ?? '')
    if (viewUid) { const view = await input.views.findByUid(input.siteId, viewUid); if (view) return enrich(view.entityUid, (await executePublicView(view, { limit: Number(props.limit ?? 20), currentDocId: String(ctx.currentDocId ?? '') || undefined, routeEntity: input.entity ?? undefined }, input.docs(view.entityUid))).items) }
    return uid ? enrich(uid, (await input.docs(uid).findMany({ sort: typeof props.sort === 'string' && props.sort ? props.sort : undefined, filters: props.filters && typeof props.filters === 'object' ? props.filters as never : undefined, limit: Number(props.limit ?? 20), status: 'published' })).items) : []
  }
  const context: CanvasContext = { routeEntity, currentDocId: String(routeEntity?.documentId ?? routeEntity?.id ?? '') || undefined, routeParams: input.routeParams, query: async (p, c) => (await query(p, c as unknown as Record<string, unknown>)).map((d) => ({ ...d, ...d.data, data: d.data })) }
  const resolvedTree = await evaluateCanvasTree(input.tree ?? [], context), groups = { header: [] as ResolvedCanvasNode[][], footer: [] as ResolvedCanvasNode[][], announcement: [] as ResolvedCanvasNode[][], sidebar: [] as ResolvedCanvasNode[][], all: [] as ResolvedCanvasNode[][] }
  for (const row of await input.store.listRegions(input.siteId)) {
    const rules = (row.visibilityRules ?? {}) as Record<string, unknown>, include = rules.includePaths as string[] | undefined, exclude = rules.excludePaths as string[] | undefined
    if (row.enabled === false || (include?.length && !include.some((p) => matchesPath(input.path, p))) || exclude?.some((p) => matchesPath(input.path, p))) continue
    const tree = await evaluateCanvasTree((row.tree ?? []) as CanvasNode[], context), region = String(row.region) as keyof typeof groups
    if (region in groups) groups[region].push(tree); groups.all.push(tree)
  }
  const segments = input.path.split('/').filter(Boolean), breadcrumbs = segments.map((part, i) => ({ label: decodeLabel(part), path: `/${segments.slice(0, i + 1).join('/')}` }))
  if (segments.length) breadcrumbs.unshift({ label: 'Accueil', path: '/' })
  return { resolvedTree, globalRegions: groups, breadcrumbs }
}
const decodeLabel = (part: string) => { try { return decodeURIComponent(part) } catch { return part } }
