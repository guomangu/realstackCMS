import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, assertTransition, canTransition, scopeForTransition, clampLockTtl, diffData, createMemoryStores, createMemoryDocStore, createMemoryLockStore, ACTOR, setup } from './cms-collaboration.support.js'
describe('Chantier 9 — diff et restauration de révisions', () => {
  it('diffData champ par champ + GET diff + POST restore sélectif', async () => {
    assert.deepEqual(diffData({ a: 1, b: 'x' }, { a: 2, b: 'x' }).filter((f) => f.changed), [{ field: 'a', revA: 1, revB: 2, changed: true }])

    const { service, site, app } = await setup()
    const doc = await service.documents(site.id, 'article').create({ data: { titre: 'v1', sku: 'S1' }, status: 'published', slug: 'a' }, ACTOR)
    await service.documents(site.id, 'article').update(doc.id, { data: { titre: 'v2' } }, ACTOR)

    const diff = await app.request(`/api/v1/cms/demo/article/${doc.id}/revisions/1/diff/2`)
    assert.equal(diff.status, 200)
    const body = (await diff.json()) as { changed: number; fields: { field: string; changed: boolean }[] }
    assert.equal(body.changed, 1)
    assert.deepEqual(body.fields.find((f) => f.field === 'titre')?.changed, true)
    assert.deepEqual(body.fields.find((f) => f.field === 'sku')?.changed, false)

    const missing = await app.request(`/api/v1/cms/demo/article/${doc.id}/revisions/1/diff/99`)
    assert.equal(missing.status, 404)

    const restore = await app.request(`/api/v1/cms/demo/article/${doc.id}/revisions/1/restore`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: ['titre'] }) })
    assert.equal(restore.status, 200)
    const restored = (await restore.json()) as { data: Record<string, unknown> }
    assert.equal(restored.data.titre, 'v1')
    assert.equal(restored.data.sku, 'S1')
  })
})
