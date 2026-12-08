import { generateLlmsDoc } from './ai-llms-doc.js'
import { compileMacroBlueprint } from './ai-macro-blueprint.js'
import { applyCompactPatch } from './ai-patch-compact.js'
import { expandSitePreset } from './ai-site-preset-compiler.js'
export interface McpBridgeDeps {
  schemaPack: (site?: string) => unknown | Promise<unknown>
  siteVerify: (site: string) => unknown | Promise<unknown>
}
const tools = [
  { name: 'cms_llms_txt', description: 'Get compact CMS control instructions.', inputSchema: { type: 'object', properties: {} } },
  { name: 'cms_schema_pack', description: 'Get schema/capabilities for a site.', inputSchema: { type: 'object', properties: { site: { type: 'string' } } } },
  { name: 'cms_macro_blueprint', description: 'Compile and validate a compact CMS blueprint.', inputSchema: { type: 'object', properties: { blueprint: { type: 'object' }, dryRun: { type: 'boolean' } }, required: ['blueprint'] } },
  { name: 'cms_preset_compile', description: 'Expand a compact site preset into a full validated blueprint and seed documents.', inputSchema: { type: 'object', properties: { preset: { type: 'string', enum: ['ecommerce','saas','community','blog','portfolio','directory'] }, slug: { type: 'string' }, name: { type: 'string' }, brandColor: { type: 'string' }, locales: { type: 'array', items: { type: 'string' } }, seedCount: { type: 'integer' } }, required: ['preset'] } },
  { name: 'cms_patch_compact', description: 'Patch a site or preview operations against a supplied blueprint.', inputSchema: { type: 'object', properties: { siteSlug: { type: 'string' }, base: { type: 'object' }, operations: { type: 'array' }, dryRun: { type: 'boolean' } }, required: ['operations'] } },
  { name: 'cms_site_verify', description: 'Verify a site schema and content configuration.', inputSchema: { type: 'object', properties: { site: { type: 'string' } }, required: ['site'] } },
]
const error = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } })
/** JSON-RPC 2.0 dispatcher for the native Model Context Protocol tool surface. */
export async function dispatchMcp(deps: McpBridgeDeps, input: unknown): Promise<Record<string, unknown>> {
  const req = input && typeof input === 'object' ? input as Record<string, any> : {}
  const id = req.id ?? null
  if (req.jsonrpc !== '2.0' || typeof req.method !== 'string') return error(id, -32600, 'Invalid Request')
  if (req.method === 'initialize') return { jsonrpc: '2.0', id, result: { protocolVersion: String(req.params?.protocolVersion ?? '2024-11-05'), capabilities: { tools: {} }, serverInfo: { name: 'realstack-cms', version: '1.0.0' } } }
  if (req.method === 'notifications/initialized') return { jsonrpc: '2.0', id }
  if (req.method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools } }
  if (req.method !== 'tools/call') return error(id, -32601, 'Method not found')
  const args = req.params?.arguments ?? {}, name = req.params?.name
  try {
    let result: unknown
    if (name === 'cms_llms_txt') result = generateLlmsDoc()
    else if (name === 'cms_schema_pack') result = await deps.schemaPack(args.site)
    else if (name === 'cms_macro_blueprint') result = compileMacroBlueprint(args)
    else if (name === 'cms_preset_compile') {
      const expanded = expandSitePreset(args)
      result = expanded.ok ? { ...compileMacroBlueprint({ blueprint: expanded.blueprint, dryRun: true }), preset: expanded.preset, seedCount: expanded.seedCount } : expanded
    }
    else if (name === 'cms_patch_compact') result = applyCompactPatch(args.base, args.operations)
    else if (name === 'cms_site_verify') result = await deps.siteVerify(String(args.site ?? ''))
    else return error(id, -32602, 'Unknown tool')
    const failed = !!result && typeof result === 'object' && 'ok' in result && (result as { ok: boolean }).ok === false
    return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: typeof result === 'string' ? result : JSON.stringify(result) }], ...(failed ? { isError: true } : {}) } }
  } catch (e) { return error(id, -32603, e instanceof Error ? e.message : 'Tool failed') }
}
