import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, blueprint, BOOTSTRAP } from './cms-ai-blueprint.support.js'

const rpc = (id: number, method: string, params: Record<string, unknown> = {}) => ({ jsonrpc: '2.0', id, method, params })
const fieldPatch = [{ kind: 'field', op: 'upsert', entityUid: 'article', value: { name: 'resume', label: 'Résumé', fieldType: 'text' } }]

test('AI MCP exposes JSON-RPC tools and compact patches preview or apply', async () => {
  const { app, registry, stores } = await setup(), headers = { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' }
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
})
