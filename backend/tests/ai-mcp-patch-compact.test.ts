import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, blueprint, BOOTSTRAP, generateToken } from './cms-ai-blueprint.support.js'

const rpc = (id: number, method: string, params: Record<string, unknown> = {}) => ({ jsonrpc: '2.0', id, method, params })
const fieldPatch = [{ kind: 'field', op: 'upsert', entityUid: 'article', value: { name: 'resume', label: 'Résumé', fieldType: 'text' } }]

test('AI MCP exposes JSON-RPC tools and compact patches preview or apply', async () => {
  const { app, registry, stores, ai, token } = await setup(), headers = { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' }
  const call = (body: unknown) => app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(body) })
  let res = await call(rpc(1, 'initialize'))
  assert.equal(res.status, 200); assert.ok((await res.json() as any).result)
  res = await call(rpc(2, 'tools/list'))
  const tools = await res.json() as any
  assert.ok(tools.result.tools.some((x: any) => x.name === 'cms_macro_blueprint'))
  assert.ok(tools.result.tools.some((x: any) => x.name === 'cms_patch_compact'))
  res = await call(rpc(3, 'tools/call', { name: 'cms_macro_blueprint', arguments: { blueprint: blueprint().blueprint } }))
  const compiled = await res.json() as any
  assert.equal(JSON.parse(compiled.result.content[0].text).ok, true)
  const seed = await call(rpc(4, 'tools/call', { name: 'cms_apply_blueprint', arguments: blueprint() }))
  assert.equal(seed.status, 200); assert.equal((await stores.sites.findBySlug('ia-site'))?.slug, 'ia-site')
  const preview = await call(rpc(5, 'tools/call', { name: 'cms_patch_compact', arguments: { siteSlug: 'ia-site', operations: fieldPatch, dryRun: true } }))
  assert.equal(JSON.parse((await preview.json() as any).result.content[0].text).applied, false)
  const applied = await app.request('/api/v1/ai/blueprint/patch-compact', { method: 'POST', headers: { ...headers, 'Idempotency-Key': 'compact-direct' }, body: JSON.stringify({ siteSlug: 'ia-site', patch: { operations: fieldPatch } }) })
  assert.equal(applied.status, 200); assert.equal((await applied.json() as any).summary.ops, 1)
  assert.ok((await registry.getSchema((await stores.sites.findBySlug('ia-site'))!.id)).entityTypes.find(x => x.uid === 'article')?.fields.some(x => x.name === 'resume'))
  const site = (await stores.sites.findBySlug('ia-site'))!
  await stores.sites.create({ slug: 'other-site', name: 'Other site' })
  const previewOnly = generateToken()
  await ai.tokens.create({ name: 'preview-only', scopes: ['site:read'], allowedSiteIds: [site.id] }, previewOnly.prefix, previewOnly.hash)
  const previewHeaders = { authorization: `Bearer ${previewOnly.plaintext}`, 'content-type': 'application/json' }
  const previewAllowed = await app.request('/api/v1/ai/mcp', { method: 'POST', headers: previewHeaders, body: JSON.stringify(rpc(10, 'tools/call', { name: 'cms_patch_compact', arguments: { siteSlug: 'ia-site', operations: fieldPatch, dryRun: true } })) })
  assert.equal(previewAllowed.status, 200)
  const previewApplyDenied = await app.request('/api/v1/ai/mcp', { method: 'POST', headers: previewHeaders, body: JSON.stringify(rpc(11, 'tools/call', { name: 'cms_patch_compact', arguments: { siteSlug: 'ia-site', operations: fieldPatch } })) })
  assert.equal(previewApplyDenied.status, 403)
  const limited = generateToken()
  await ai.tokens.create({ name: 'site-agent', scopes: ['ai:read', 'site:read', 'blueprint:apply'], allowedSiteIds: [site.id] }, limited.prefix, limited.hash)
  const scopedHeaders = { authorization: `Bearer ${limited.plaintext}`, 'content-type': 'application/json' }
  const toolList = await app.request('/api/v1/ai/mcp', { method: 'POST', headers: scopedHeaders, body: JSON.stringify(rpc(6, 'tools/list')) })
  assert.equal(toolList.status, 200)
  const sitePatch = { siteSlug: 'ia-site', operations: fieldPatch }
  const patched = await app.request('/api/v1/ai/mcp', { method: 'POST', headers: scopedHeaders, body: JSON.stringify(rpc(7, 'tools/call', { name: 'cms_patch_compact', arguments: sitePatch })) })
  assert.equal(patched.status, 200); assert.ok((await patched.json() as any).result)
  const directAllowed = await app.request('/api/v1/ai/blueprint/patch-compact', { method: 'POST', headers: scopedHeaders, body: JSON.stringify({ siteSlug: 'ia-site', patch: { operations: fieldPatch }, dryRun: true }) })
  assert.equal(directAllowed.status, 200)
  const directDenied = await app.request('/api/v1/ai/blueprint/patch-compact', { method: 'POST', headers: scopedHeaders, body: JSON.stringify({ siteSlug: 'other-site', patch: { operations: fieldPatch } }) })
  assert.equal(directDenied.status, 403); assert.equal((await directDenied.json() as any).error.code, 'SITE_NOT_ALLOWED')
  const directUnknown = await app.request('/api/v1/ai/blueprint/patch-compact', { method: 'POST', headers: scopedHeaders, body: JSON.stringify({ siteSlug: 'unknown-site', patch: { operations: fieldPatch } }) })
  assert.equal(directUnknown.status, 403); assert.equal((await directUnknown.json() as any).error.code, 'SITE_NOT_ALLOWED')
  const denied = await app.request('/api/v1/ai/mcp', { method: 'POST', headers: scopedHeaders, body: JSON.stringify(rpc(8, 'tools/call', { name: 'cms_patch_compact', arguments: { ...sitePatch, siteSlug: 'other-site' } })) })
  assert.equal(denied.status, 403); assert.equal((await denied.json() as any).error.code, 'SITE_NOT_ALLOWED')
  const deniedMissing = await app.request('/api/v1/ai/mcp', { method: 'POST', headers: scopedHeaders, body: JSON.stringify(rpc(9, 'tools/call', { name: 'cms_patch_compact', arguments: { operations: fieldPatch } })) })
  assert.equal(deniedMissing.status, 403)
  const preset = await app.request('/api/v1/ai/site-presets/compile', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ preset: 'blog', slug: 'preset-demo' }) })
  assert.equal(preset.status, 200); assert.equal((await preset.json() as any).compiled, true)
})
