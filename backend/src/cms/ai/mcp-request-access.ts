import type { Context } from 'hono'
import type { Authorizer, ActorContext } from '../auth/authorizer.js'
import type { SiteStore } from '../admin/site-store.js'
import { ApiError } from '../../lib/errors.js'
import { assertBlueprintSiteAccess } from './blueprint-site-access.js'

const fixedScopes: Record<string, string> = {
  cms_apply_blueprint: 'blueprint:apply', cms_query_documents: 'content:read', cms_preset_compile: 'ai:read',
  cms_macro_blueprint: 'ai:read', cms_llms_txt: 'ai:read', cms_capabilities: 'ai:read',
  cms_patch_compact: 'blueprint:apply', cms_schema_pack: 'site:read', cms_site_verify: 'site:read',
  cms_semantic_search: 'content:read', cms_blueprint_diff: 'site:read', cms_list_canvas_components: 'pages:read',
  cms_upsert_card_template: 'cards:write',
  cms_apply_recipe: 'blueprint:apply', cms_validate_canvas_tree: 'pages:read', cms_save_page_tree: 'pages:write',
}
const siteTools = new Set(['cms_apply_blueprint', 'cms_query_documents', 'cms_mutate_document', 'cms_patch_compact', 'cms_schema_pack', 'cms_site_verify', 'cms_capabilities', 'cms_semantic_search', 'cms_blueprint_diff', 'cms_list_canvas_components', 'cms_upsert_card_template', 'cms_apply_recipe', 'cms_validate_canvas_tree', 'cms_save_page_tree'])

export function mcpRequiredScope(method: string, name: string, args: Record<string, any>): string {
  if (method !== 'tools/call') return 'ai:read'
  if (name === 'cms_mutate_document') return args.op === 'publish' ? 'content:publish' : 'content:write'
  if (name === 'cms_patch_compact' && args.dryRun) return 'site:read'
  const scope = fixedScopes[name]
  if (!scope) throw new ApiError(403, 'MCP_SCOPE_UNMAPPED', 'No API scope is defined for this MCP tool.')
  return scope
}

export const isMcpToolSupported = (name: string) => name in fixedScopes || name === 'cms_mutate_document'

export async function authorizeMcpRequest(auth: Authorizer, sites: SiteStore, c: Context, method: string, name = '', args: Record<string, any> = {}): Promise<ActorContext> {
  const actor = await auth.authorize(c, mcpRequiredScope(method, name, args))
  const blueprint = args.blueprint?.blueprint ?? args.blueprint
  const slug = name === 'cms_apply_blueprint' ? blueprint?.site?.slug
    : name === 'cms_schema_pack' || name === 'cms_site_verify' ? args.site ?? args.siteSlug
      : args.siteSlug ?? args.site
  if (slug || siteTools.has(name)) await assertBlueprintSiteAccess(sites, c, actor, String(slug ?? ''))
  return actor
}
