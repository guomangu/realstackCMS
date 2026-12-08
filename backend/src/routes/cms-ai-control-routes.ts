import type { Hono } from 'hono'
import { z } from 'zod'
import { dispatchMcp } from '../cms/ai/ai-mcp-bridge.js'
import { buildCapabilities } from '../cms/ai/capabilities-service.js'
import { patchCompactSite } from '../cms/ai/ai-patch-service.js'
import { RECIPE_CATALOG } from '../cms/canvas/recipe-catalog.js'
import type { Authorizer } from '../cms/auth/authorizer.js'
import type { McpDeps } from '../mcp/cms-mcp-handler.js'
import { handleMcpRequest } from '../mcp/cms-mcp-handler.js'
import type { ApplierDeps } from '../cms/ai/blueprint-applier.js'
import { compileMacroBlueprint } from '../cms/ai/ai-macro-blueprint.js'
import { expandSitePreset } from '../cms/ai/ai-site-preset-compiler.js'

type Deps = McpDeps & Partial<ApplierDeps>
const Rpc = z.object({ jsonrpc: z.literal('2.0'), id: z.union([z.string(), z.number(), z.null()]).optional(), method: z.string(), params: z.record(z.string(), z.unknown()).optional() })
const bridgeNames = new Set(['cms_llms_txt', 'cms_schema_pack', 'cms_macro_blueprint', 'cms_patch_compact', 'cms_site_verify'])
const readTools = new Set(['cms_llms_txt', 'cms_schema_pack', 'cms_macro_blueprint', 'cms_site_verify', 'cms_capabilities', 'cms_query_documents', 'cms_semantic_search', 'cms_blueprint_diff', 'cms_list_canvas_components'])
const compact = (r: Record<string, any>, dryRun: boolean) => ({ applied: r.applied, dryRun, replayed: r.replayed ?? false, siteSlug: r.siteSlug, snapshotId: r.snapshotId, summary: r.summary })
const rpcError = (id: unknown, error: unknown) => ({ jsonrpc: '2.0', id: id ?? null, error: { code: -32000, message: error instanceof Error ? error.message : 'MCP request failed' } })

export function registerAiControlRoutes(router: Hono, deps: Deps, auth: Authorizer): void {
  const bridge = {
    schemaPack: async (site?: string) => ({ ...await buildCapabilities(deps, site), recipes: RECIPE_CATALOG.map(x => x.id) }),
    siteVerify: async (slug: string) => {
      const site = await deps.sites.findBySlug(slug)
      if (!site) return { ok: false, siteSlug: slug, error: 'SITE_NOT_FOUND' }
      const schema = await deps.registry.getSchema(site.id)
      return { ok: true, siteSlug: slug, entities: schema.entityTypes.length }
    },
  }
  router.post('/api/v1/ai/mcp', async c => {
    const body = Rpc.parse(await c.req.json().catch(() => ({})))
    const name = String(body.params?.name ?? ''), args = body.params?.arguments as Record<string, any> | undefined
    const dryRun = Boolean(args?.dryRun)
    const readOnly = readTools.has(name) || (name === 'cms_patch_compact' && dryRun)
    const actor = await auth.authorize(c, body.method === 'tools/call' && !readOnly ? 'sites:write' : 'sites:read')
    if (body.method === 'initialize' || body.method === 'notifications/initialized') return c.json(await dispatchMcp(bridge, body))
    if (body.method === 'tools/list') {
      const [legacy, extra] = await Promise.all([handleMcpRequest(deps, body), dispatchMcp(bridge, body)])
      const result = legacy as Record<string, any>, additions = (extra as Record<string, any>).result?.tools ?? []
      additions.push({ name: 'cms_preset_compile', description: 'Compile a compact site preset.', inputSchema: { type: 'object', properties: { blueprint: { type: 'object' }, dryRun: { type: 'boolean' } } } })
      result.result.tools.push(...additions.filter((tool: any) => !result.result.tools.some((x: any) => x.name === tool.name)))
      return c.json(result)
    }
    if (body.method === 'tools/call' && bridgeNames.has(name)) {
      try {
        const result = name === 'cms_patch_compact' && args?.siteSlug
          ? await patchCompactSite(deps as ApplierDeps, String(args.siteSlug), args.operations, dryRun, c.req.header('Idempotency-Key'), actor)
          : null
        if (result) return c.json({ jsonrpc: '2.0', id: body.id ?? null, result: { content: [{ type: 'text', text: JSON.stringify(result) }] } })
        return c.json(await dispatchMcp(bridge, body))
      } catch (error) { return c.json(rpcError(body.id, error)) }
    }
    if (body.method === 'tools/call' && name === 'cms_preset_compile') {
      const compiled = compileMacroBlueprint(expandSitePreset(args ?? {}))
      return c.json({ jsonrpc: '2.0', id: body.id ?? null, result: { content: [{ type: 'text', text: JSON.stringify(compiled) }], ...(compiled.ok ? {} : { isError: true }) } })
    }
    return c.json(await handleMcpRequest(deps, body))
  })
  router.post('/api/v1/ai/blueprint/patch-compact', async c => {
    const raw = await c.req.json().catch(() => ({})) as Record<string, any>, dryRun = Boolean(raw.dryRun)
    const actor = await auth.authorize(c, dryRun ? 'sites:read' : 'sites:write')
    const result = await patchCompactSite(deps as ApplierDeps, String(raw.siteSlug ?? ''), raw.patch?.operations ?? raw.operations, dryRun, c.req.header('Idempotency-Key'), actor)
    return c.json(compact(result, dryRun))
  })
}
