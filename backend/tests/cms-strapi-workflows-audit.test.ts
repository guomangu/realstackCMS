import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { auditCsvCell } from '../src/routes/cms-admin-audit.js'
import { canTransition } from '../src/cms/collaboration/workflow.js'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryWorkflowStore } from '../src/cms/collaboration/workflow-store.memory.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'

describe('workflow and audit safeguards', () => {
  it('accepts legal review transitions and rejects illegal ones', () => {
    assert.equal(canTransition('draft', 'in_review'), true)
    assert.equal(canTransition('published', 'approved'), false)
  })
  it('escapes RFC4180 quotes and neutralizes spreadsheet formulas', () => {
    assert.equal(auditCsvCell('=1+1'), "\"'=1+1\"")
    assert.equal(auditCsvCell('a,"b"'), '"a,""b"""')
  })
  it('creates ordered configurable workflow stages over admin routes', async () => {
    const sites = createMemoryStores().sites, site = await sites.create({ slug: 'workflow-site', name: 'Workflow' })
    const workflows = createMemoryWorkflowStore(), app = createApp({ adminSites: { sites }, workflows: { sites, workflows, docs: {} as never } })
    const url = `/api/v1/admin/sites/${site.slug}/workflows`, response = await app.request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Editorial', entityUids: ['article'], stages: [{ name: 'Review', position: 0 }, { name: 'Approved', position: 1 }] }) })
    assert.equal(response.status, 201)
    assert.equal((await (await app.request(url)).json() as { items: Array<{ stages: unknown[] }> }).items[0].stages.length, 2)
  })
  it('requires the configured workflow stage before publishing', async () => {
    const stores = createMemoryStores(), site = await stores.sites.create({ slug: 'required-workflow', name: 'Required' }), docs = createMemoryDocStore(), workflows = createMemoryWorkflowStore()
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) }), schema = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    await schema.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'Article', pluralName: 'Articles' }, [{ name: 'title', label: 'Title', fieldType: 'string' }])
    const workflow = await workflows.create(site.id, { name: 'Review', entityUids: ['article'], isDefault: true, stages: [{ name: 'Ready', color: '#0f0', position: 0, permissionsCanMoveFrom: [], permissionsCanMoveTo: [] }] })
    await workflows.update(site.id, workflow.id, { requiredStageId: workflow.stages[0].id })
    const service = createDocumentService({ store: docs, registry, workflows }), document = await service.documents(site.id, 'article').create({ data: { title: 'Post' } }, { type: 'system', id: 'test', scopes: ['*'] })
    await assert.rejects(() => service.documents(site.id, 'article').publish(document.id, {}, { type: 'system', id: 'test', scopes: ['*'] }), { code: 'WORKFLOW_STAGE_REQUIRED' })
    const app = createApp({ adminSites: { sites: stores.sites }, documents: { sites: stores.sites, service }, workflows: { sites: stores.sites, workflows, docs } })
    assert.equal((await app.request(`/api/v1/cms/${site.slug}/article/${document.id}/stage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ stageId: workflow.stages[0].id }) })).status, 200)
    assert.equal((await service.documents(site.id, 'article').publish(document.id, {}, { type: 'system', id: 'test', scopes: ['*'] })).status, 'published')
  })
  it('serves audit logs and CSV export over HTTP without losing Hono request context', async () => {
    const stores = createMemoryStores(), { audit } = createMemoryAiStores(), site = await stores.sites.create({ slug: 'audit-site', name: 'Audit' })
    const app = createApp({ adminSites: { sites: stores.sites }, cms: { sites: stores.sites, audit } as never })
    await audit.log({ siteId: site.id, actorType: 'user', actorId: 'u1', action: 'doc.publish', resourceType: 'document', resourceId: 'd1', diffSummary: { ok: true } })
    assert.equal((await app.request(`/api/v1/admin/sites/${site.slug}/audit-logs?limit=25&offset=0`)).status, 200)
    const csv = await app.request(`/api/v1/admin/sites/${site.slug}/audit-logs/export?format=csv`)
    assert.equal(csv.status, 200)
    assert.match(await csv.text(), /doc\.publish/)
  })
})
