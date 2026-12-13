import assert from 'node:assert/strict'
import test from 'node:test'
import { compileMacroBlueprint } from '../src/cms/ai/ai-macro-blueprint.js'
import { generateToken, setup } from './cms-ai-blueprint.support.js'

const rpc = (name: string, args?: Record<string, unknown>, method = 'tools/call') => ({ jsonrpc: '2.0', id: 1, method, params: { name, arguments: args } })

test('MCP applies per-tool scopes and canonical site allowlists before dispatch', async () => {
  const { app, stores, ai } = await setup(), site = await stores.sites.create({ slug: 'mcp-allowed', name: 'Allowed' })
  await stores.sites.create({ slug: 'mcp-other', name: 'Other' })
  await stores.entities.create(site.id, { uid: 'article', displayName: 'Article', singularName: 'Article', pluralName: 'Articles' }, [{ name: 'title', label: 'Title', fieldType: 'string' }])
  const issue = async (scopes: string[]) => {
    const token = generateToken()
    await ai.tokens.create({ name: 'mcp-scoped', scopes, allowedSiteIds: [site.id] }, token.prefix, token.hash)
    return { authorization: `Bearer ${token.plaintext}`, 'content-type': 'application/json' }
  }
  const request = (headers: Record<string, string>, tool: string, args?: Record<string, unknown>) => app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc(tool, args)) })
  const reader = await issue(['content:read'])
  assert.equal((await request(reader, 'cms_query_documents', { siteSlug: site.slug, entityUid: 'article' })).status, 200)
  const legacyQuery = (slug: string) => app.request('/api/v1/mcp', { method: 'POST', headers: reader, body: JSON.stringify(rpc('cms_query_documents', { siteSlug: slug, entityUid: 'article' })) })
  assert.equal((await legacyQuery(site.slug)).status, 200)
  assert.equal((await legacyQuery('mcp-other')).status, 403)
  const legacyApplyDenied = await app.request('/api/v1/mcp', { method: 'POST', headers: reader, body: JSON.stringify(rpc('cms_apply_blueprint', { blueprint: { site: { slug: site.slug, name: 'Allowed' } }, dryRun: true })) })
  assert.equal(legacyApplyDenied.status, 403)
  assert.equal((await request(reader, 'cms_query_documents', { siteSlug: 'mcp-other', entityUid: 'article' })).status, 403)
  assert.equal((await request(reader, 'cms_query_documents', { entityUid: 'article' })).status, 403)
  assert.equal((await request(reader, 'cms_apply_blueprint', { blueprint: { site: { slug: site.slug, name: 'Allowed' } }, dryRun: true })).status, 403)
  const applier = await issue(['blueprint:apply'])
  assert.equal((await request(applier, 'cms_apply_blueprint', { blueprint: { site: { slug: site.slug, name: 'Allowed' } }, dryRun: true })).status, 200)
  assert.equal((await request(applier, 'cms_apply_blueprint', { blueprint: { site: { slug: 'mcp-other', name: 'Other' } }, dryRun: true })).status, 403)
  const writer = await issue(['content:write'])
  assert.equal((await request(writer, 'cms_mutate_document', { siteSlug: site.slug, entityUid: 'article', op: 'publish', id: 'missing' })).status, 403)
  assert.equal((await request(writer, 'cms_mutate_document', { siteSlug: 'mcp-other', entityUid: 'article', op: 'create', input: { data: { title: 'Denied' } } })).status, 403)
  const genericWriter = await issue(['site:write'])
  assert.equal((await request(genericWriter, 'cms_upsert_form', { siteSlug: site.slug, uid: 'form' })).status, 403)
  assert.equal((await request(genericWriter, 'cms_rollback_snapshot', { snapshotId: 'snapshot-other' })).status, 403)
})

test('preset compile works with ai:read alone and tool discovery exposes scoped arguments', async () => {
  const { app, ai, stores } = await setup(), site = await stores.sites.create({ slug: 'compile-site', name: 'Compile' }), token = generateToken()
  const foreign = await stores.sites.create({ slug: 'compile-foreign', name: 'Foreign' })
  await ai.tokens.create({ name: 'compile-only', scopes: ['ai:read'], allowedSiteIds: [site.id] }, token.prefix, token.hash)
  const headers = { authorization: `Bearer ${token.plaintext}`, 'content-type': 'application/json' }
  const compiled = await app.request('/api/v1/ai/site-presets/compile', { method: 'POST', headers, body: JSON.stringify({ preset: 'blog', slug: 'compiled' }) })
  assert.equal(compiled.status, 200)
  const presetTool = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc('cms_preset_compile', { preset: 'blog', slug: 'compiled' })) })
  assert.equal(presetTool.status, 200)
  const listed = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify(rpc('', undefined, 'tools/list')) })
  const tools = (await listed.json() as any).result.tools
  assert.ok(tools.some((tool: any) => tool.name === 'cms_apply_blueprint'))
  assert.deepEqual(tools.find((tool: any) => tool.name === 'cms_query_documents').inputSchema.required, ['siteSlug', 'entityUid'])
  assert.equal(tools.some((tool: any) => tool.name === 'cms_rollback_snapshot'), false)
  const snapshot = await ai.snapshots.create({ siteId: foreign.id, label: 'foreign', payload: {} }), rollback = generateToken()
  await ai.tokens.create({ name: 'rollback-agent', scopes: ['snapshot:rollback'], allowedSiteIds: [site.id] }, rollback.prefix, rollback.hash)
  const deniedRollback = await app.request(`/api/v1/ai/snapshots/${snapshot.id}/rollback`, { method: 'POST', headers: { authorization: `Bearer ${rollback.plaintext}` } })
  assert.equal(deniedRollback.status, 403)
  const macro = compileMacroBlueprint({ site: { slug: site.slug, name: site.name } })
  assert.equal(macro.ok, true)
  if (!macro.ok) return
  const localSnapshot = await ai.snapshots.create({ siteId: site.id, label: 'local', payload: { blueprint: macro.request.blueprint } })
  const allowedDiff = await app.request(`/api/v1/ai/snapshots/${localSnapshot.id}/diff`, { headers })
  const deniedDiff = await app.request(`/api/v1/ai/snapshots/${snapshot.id}/diff`, { headers })
  assert.equal(allowedDiff.status, 200)
  assert.equal(deniedDiff.status, 403)
})
