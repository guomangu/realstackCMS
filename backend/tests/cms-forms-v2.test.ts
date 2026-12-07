import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { allowAllAuthorizer } from '../src/cms/auth/authorizer.js'
import { createApp } from '../src/app.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { hydrateForm, hydrateSubmission } from '../src/cms/plugins/builtin/forms/forms-store.drizzle.js'
import { computeFormValues, evalCondition, evalFormula } from '../src/cms/plugins/builtin/forms/forms-logic.js'
import { callMcpTool, MCP_TOOL_NAMES } from '../src/mcp/cms-mcp-tools.js'

const site = { id: 'site-1', slug: 'test-site' }
const store = createMemoryFormStore()
const docs: { input?: { data?: Record<string, unknown> } } = {}
const documentService = { documents: () => ({ create: async (input: Record<string, unknown>) => { docs.input = input; return { id: 'doc-1' } }, update: async () => ({ id: 'doc-1' }) }) }

test('safe form formulas, conditions and computed server values', () => {
  assert.equal(evalFormula('a * 2 + 1', { a: 3 }), 7)
  assert.equal(evalFormula('sum(rows.price)', { rows: [{ price: 2 }, { price: 3 }] }), 5)
  assert.equal(evalFormula('1 / 0', {}), 0)
  assert.equal(evalCondition({ field: 'a', op: 'gt', value: 2 }, { a: 3 }), true)
  assert.deepEqual(computeFormValues([{ name: 'total_calc', label: 'Total', type: 'computed', formula: 'qty * price' }], { qty: 6, price: 10, total_calc: 999 }), { total_calc: 60 })
})

test('core forms route validates, computes, creates mapped content and persists results', async () => {
  const cms = { sites: { findBySlug: async () => site } }
  const app = createApp({ cms: cms as never, authorizer: allowAllAuthorizer, forms: { store, documents: documentService } })
  await store.upsertForm({ siteId: site.id, uid: 'quote', name: 'Quote', entityUid: 'devis', fields: [{ name: 'qty', label: 'Qty', type: 'number', required: true }, { name: 'price', label: 'Price', type: 'number', required: true }, { name: 'total_calc', label: 'Total', type: 'computed', formula: 'qty * price' }], contentMapping: { enabled: true, fields: { total_calc: { entityField: 'total', source: 'computed' } } } })
  const url = '/api/v1/forms/test-site/quote/submissions'
  const invalid = await app.request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { qty: 6 } }) })
  assert.equal(invalid.status, 400)
  const valid = await app.request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { qty: 6, price: 10, total_calc: 1 } }) })
  assert.equal(valid.status, 201)
  const result = await valid.json() as { ok: boolean; computed: Record<string, unknown>; targetDocumentId: string; moderationStatus: string }
  assert.deepEqual(result, { ok: true, id: (await store.listSubmissions(site.id))[0]?.id, status: 'received', moderationStatus: 'published', computed: { total_calc: 60 }, targetDocumentId: 'doc-1' })
  assert.deepEqual(docs.input?.data, { total: 60 })
})

test('Drizzle row hydration preserves v2 fields and core MCP form tools are registered', async () => {
  const now = new Date('2026-01-01T00:00:00Z')
  const form = hydrateForm({ id: 'f', siteId: 'site-1', uid: 'x', name: 'X', entityUid: 'devis', fields: [], steps: [{ id: 's1' }], contentMapping: { enabled: true }, accessPolicy: { submitRole: 'public' }, moderationEnabled: true, honeypot: 'website', status: 'published', createdAt: now, updatedAt: now } as never)
  const submission = hydrateSubmission({ id: 's', siteId: 'site-1', formId: 'f', data: {}, computed: { total: 3 }, moderationStatus: 'pending', targetDocumentId: 'd', ownerUserId: 'u', editTokenHash: 'hash', ip: null, status: 'received', createdAt: now, updatedAt: now } as never)
  assert.deepEqual([form.steps, form.contentMapping, form.accessPolicy, form.moderationEnabled], [[{ id: 's1' }], { enabled: true }, { submitRole: 'public' }, true])
  assert.deepEqual([submission.computed, submission.moderationStatus, submission.targetDocumentId, submission.ownerUserId, submission.editTokenHash], [{ total: 3 }, 'pending', 'd', 'u', 'hash'])
  assert.ok(MCP_TOOL_NAMES.includes('cms_list_forms') && MCP_TOOL_NAMES.includes('cms_upsert_form'))
  const deps = { sites: { findBySlug: async () => site }, forms: store } as never
  await callMcpTool(deps, 'cms_upsert_form', { siteSlug: site.slug, uid: 'mcp-form', name: 'MCP Form' })
  assert.ok(await store.findFormByUid(site.id, 'mcp-form'))
})
