import type { McpDeps } from './cms-mcp-handler.js'
import { BUILTIN_COMPONENTS } from '../cms/canvas/builtin-components.js'
import { validateCanvasTree } from '../cms/canvas/canvas-validator.js'
import { ApiError } from '../lib/errors.js'
import { applyRecipe } from '../cms/canvas/recipes.js'
export async function callCanvasMcp(deps: McpDeps, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (name === 'cms_apply_recipe') return applyRecipe(deps as never, String(args.siteSlug), String(args.recipeId))
  const site = await deps.sites.findBySlug(String(args.siteSlug)); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
  const custom = await deps.canvas?.listComponents(site.id) ?? []
  if (name === 'cms_list_canvas_components') return { items: [...BUILTIN_COMPONENTS, ...custom] }
  if (name === 'cms_validate_canvas_tree') { const errors = validateCanvasTree(args.tree as never[], custom as never); return { valid: !errors.length, errors } }
  const id = String(args.pageId), page = await deps.pages.findById(id)
  if (!page || page.siteId !== site.id) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page not found')
  return deps.pages.upsert(site.id, page.id, { ...page, tree: args.tree as never[] })
}
