import assert from 'node:assert/strict'
import test from 'node:test'
import { compileMacroBlueprint } from '../src/cms/ai/ai-macro-blueprint.js'
import { generateToken, setup } from './cms-ai-blueprint.support.js'

const rpc = (name: string, args?: Record<string, unknown>, method = 'tools/call') => ({ jsonrpc: '2.0', id: 1, method, params: { name, arguments: args } })

test('MCP tool discovery and all site-bound calls use explicit tenant contracts', async () => {
  const { app, stores, ai } = await setup(), site = await stores.sites.create({ slug: 'tool-site-a', name: 'Allowed' }), other = await stores.sites.create({ slug: 'tool-site-b', name: 'Other' })
  await stores.entities.create(site.id, { uid: 'article', displayName: 'Article', singularName: 'Article', pluralName: 'Articles' }, [{ name: 'title', label: 'Title', fieldType: 'string' }])
  const token = generateToken(), scopes = ['ai:read', 'site:read', 'site:write', 'blueprint:apply', 'content:read', 'content:write', 'content:publish', 'pages:read', 'pages:write', 'cards:write']
  await ai.tokens.create({ name: 'all-site-tools', scopes, allowedSiteIds: [site.id] }, token.prefix, token.hash)
  const headers = { authorization: `Bearer ${token.plaintext}`, 'content-type': 'application/json' }
  const listed = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc('', undefined, 'tools/list')) })
  const tools = (await listed.json() as any).result.tools, names = tools.map((tool: any) => tool.name).sort()
  const expected = ['cms_apply_blueprint', 'cms_apply_recipe', 'cms_blueprint_diff', 'cms_capabilities', 'cms_list_canvas_components', 'cms_llms_txt', 'cms_macro_blueprint', 'cms_mutate_document', 'cms_patch_compact', 'cms_preset_compile', 'cms_query_documents', 'cms_schema_pack', 'cms_semantic_search', 'cms_site_verify', 'cms_upsert_card_template', 'cms_validate_canvas_tree', 'cms_save_page_tree'].sort()
  assert.deepEqual(names, expected)
  const required: Record<string, string[]> = { cms_apply_blueprint: ['blueprint'], cms_query_documents: ['siteSlug', 'entityUid'], cms_mutate_document: ['siteSlug', 'entityUid', 'op'], cms_capabilities: ['siteSlug'], cms_semantic_search: ['siteSlug', 'entityUid', 'q'], cms_blueprint_diff: ['siteSlug', 'blueprint'], cms_list_canvas_components: ['siteSlug'], cms_upsert_card_template: ['siteSlug', 'input'], cms_apply_recipe: ['siteSlug', 'recipeId'], cms_validate_canvas_tree: ['siteSlug', 'tree'], cms_save_page_tree: ['siteSlug', 'pageId', 'tree'], cms_schema_pack: ['site'], cms_site_verify: ['site'], cms_patch_compact: ['siteSlug', 'operations'], cms_macro_blueprint: ['blueprint'], cms_preset_compile: ['preset'] }
  for (const [name, keys] of Object.entries(required)) assert.deepEqual(tools.find((tool: any) => tool.name === name).inputSchema.required, keys, name)

  const compiled = compileMacroBlueprint({ site: { slug: site.slug, name: site.name } })
  assert.equal(compiled.ok, true)
  if (!compiled.ok) return
  const calls: [string, Record<string, unknown>][] = [
    ['cms_apply_blueprint', { dryRun: true, blueprint: { site: { slug: site.slug, name: site.name }, entityTypes: [] } }],
    ['cms_query_documents', { siteSlug: site.slug, entityUid: 'article' }], ['cms_mutate_document', { siteSlug: site.slug, entityUid: 'article', op: 'publish', id: 'missing' }],
    ['cms_patch_compact', { siteSlug: site.slug, operations: [], dryRun: true }], ['cms_schema_pack', { site: site.slug }], ['cms_site_verify', { site: site.slug }],
    ['cms_capabilities', { siteSlug: site.slug }], ['cms_semantic_search', { siteSlug: site.slug, entityUid: 'article', q: 'sample' }],
    ['cms_blueprint_diff', { siteSlug: site.slug, blueprint: compiled.request.blueprint }], ['cms_list_canvas_components', { siteSlug: site.slug }],
    ['cms_upsert_card_template', { siteSlug: site.slug, input: { uid: 'mcp-card', name: 'Card', entityUid: 'article' } }],
    ['cms_apply_recipe', { siteSlug: site.slug, recipeId: 'unknown-recipe' }], ['cms_validate_canvas_tree', { siteSlug: site.slug, tree: [] }],
    ['cms_save_page_tree', { siteSlug: site.slug, pageId: 'missing', tree: [] }],
  ]
  for (const [name, args] of calls) {
    const allowed = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc(name, args)) })
    assert.equal(allowed.status, 200, `${name} should pass its site allowlist`)
    if (name === 'cms_capabilities' || name === 'cms_schema_pack') {
      const payload = await allowed.json() as { result: { content: { text: string }[] } }
      const manifest = JSON.parse(payload.result.content[0].text) as { sites: { slug: string }[] }
      assert.deepEqual(manifest.sites.map((item) => item.slug), [site.slug])
    }
    const foreign = name === 'cms_apply_blueprint' ? { ...args, blueprint: { site: { slug: other.slug, name: other.name }, entityTypes: [] } }
      : name === 'cms_schema_pack' || name === 'cms_site_verify' ? { ...args, site: other.slug } : { ...args, siteSlug: other.slug }
    const denied = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc(name, foreign)) })
    assert.equal(denied.status, 403, `${name} must reject a foreign site before dispatch`)
  }
  const mutate = (args: Record<string, unknown>) => app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc('cms_mutate_document', args)) })
  const create = { siteSlug: site.slug, entityUid: 'article', op: 'create', input: { data: { title: 'MCP article' } } }
  const created = await mutate(create); assert.equal(created.status, 200)
  const createJson = await created.json() as { result?: { content: { text: string }[] }; error?: unknown }
  assert.equal(createJson.error, undefined)
  const document = JSON.parse(createJson.result!.content[0].text) as { id: string }
  for (const op of ['update', 'publish', 'delete']) {
    const args = { siteSlug: site.slug, entityUid: 'article', op, id: document.id, input: { data: { title: 'Updated MCP article' } } }
    const allowed = await mutate(args); assert.equal(allowed.status, 200, `${op} should pass its site allowlist`)
    assert.equal((await allowed.json() as { error?: unknown }).error, undefined)
    const denied = await mutate({ ...args, siteSlug: other.slug })
    assert.equal(denied.status, 403, `${op} must reject a foreign site before dispatch`)
  }
  assert.equal((await mutate({ ...create, siteSlug: other.slug })).status, 403, 'foreign create must be rejected')
})
