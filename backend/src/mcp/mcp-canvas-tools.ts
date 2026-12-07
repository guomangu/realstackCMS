import type { McpDeps } from './cms-mcp-handler.js'
import { BUILTIN_COMPONENTS } from '../cms/canvas/builtin-components.js'
import { validateCanvasTree } from '../cms/canvas/canvas-validator.js'
import { ApiError } from '../lib/errors.js'
import { applyRecipe } from '../cms/canvas/recipes.js'
import { generateCanvasTree } from '../cms/canvas/canvas-generator.js'
import { auditSiteLinks } from '../cms/seo/link-auditor.js'
import { runPublicSearch } from '../routes/cms-render-search.js'
export async function callCanvasMcp(deps: McpDeps, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (name === 'cms_public_search') {
    const site = await deps.sites.findBySlug(String(args.siteSlug))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
    const query = String(args.q ?? '').trim(), limit = Number(args.limit ?? 10)
    if (!query) throw new ApiError(400, 'INVALID_SEARCH', 'Query required')
    if (!Number.isInteger(limit)) throw new ApiError(400, 'INVALID_LIMIT', 'Limit must be an integer')
    return runPublicSearch(deps as never, site, query, args.entity ? String(args.entity) : undefined, Math.max(1, Math.min(25, limit)))
  }
  if (name === 'cms_react_document') { const site=await deps.sites.findBySlug(String(args.siteSlug)); if(!site)throw new ApiError(404,'SITE_NOT_FOUND','Site not found'); const api=deps.documents.documents(site.id,String(args.entityUid)), doc=await api.findOne(String(args.docId),{status:'all'}); if(!doc)throw new ApiError(404,'DOCUMENT_NOT_FOUND','Document not found'); const type=['like','upvote','bookmark'].includes(String(args.type))?String(args.type):'like', delta=args.delta===-1?-1:1, reactions={...((doc.data.reactions??{}) as Record<string,number>)}; reactions[type]=Math.max(0,Number(reactions[type]??0)+delta); const likes=Math.max(0,Number(doc.data.likes??0)+(type==='like'?delta:0)); await api.update(doc.id,{data:{...doc.data,likes,reactions}},{type:'ai',id:'mcp',scopes:['*']}); await deps.tagCache?.invalidateTags([`site:${site.id}`,`doc:${doc.id}`]); await deps.events?.emit({type:'document.reacted',siteId:site.id,documentId:doc.id,entityUid:doc.entityUid,payload:{type,delta,likes,reactions}}); return {ok:true,id:doc.id,type,likes,reactions} }
  if (name === 'cms_apply_recipe') return applyRecipe(deps as never, String(args.siteSlug), String(args.recipeId))
  if (name === 'cms_audit_links') { const site = await deps.sites.findBySlug(String(args.siteSlug)); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found'); return auditSiteLinks({ siteId: site.id, registry: deps.registry, service: deps.documents, pages: deps.pages, redirects: deps.redirects }) }
  if (name === 'cms_generate_canvas_tree') { const site = await deps.sites.findBySlug(String(args.siteSlug)); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found'); const entityUid = args.entityUid ? String(args.entityUid) : undefined; return { tree: generateCanvasTree({ prompt: String(args.prompt ?? ''), entityUid, entities: await deps.entities.listBySite(site.id), layout: String(args.layout ?? '') }), entityUid } }
  const site = await deps.sites.findBySlug(String(args.siteSlug)); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
  const custom = await deps.canvas?.listComponents(site.id) ?? []
  if (name === 'cms_list_canvas_components') return { items: [...BUILTIN_COMPONENTS, ...custom] }
  if (name === 'cms_validate_canvas_tree') { const errors = validateCanvasTree(args.tree as never[], custom as never); return { valid: !errors.length, errors } }
  const id = String(args.pageId), page = await deps.pages.findById(id)
  if (!page || page.siteId !== site.id) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page not found')
  return deps.pages.upsert(site.id, page.id, { ...page, tree: args.tree as never[] })
}
