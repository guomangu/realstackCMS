import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, clampLimit, parseSort, createMemoryStores, createMemoryDocStore, ActorContext, DocumentEnvelope, actor, setup, seedArticles } from './cms-documents.support.js'
describe('Phase 2 — Document Service Engine', () => {


  it('tri : accepte "-champ" (desc), "champ" (asc) et "champ:dir" (regression 400 sur "-age")', async () => {
    const { service, app, site } = await setup()
    await seedArticles(service, site.id)
    assert.deepEqual(parseSort('-age'), [{ field: 'age', dir: 'desc' }])
    assert.deepEqual(parseSort('prix'), [{ field: 'prix', dir: 'asc' }])
    assert.deepEqual(parseSort('+prix'), [{ field: 'prix', dir: 'asc' }])
    assert.deepEqual(parseSort(['prix:asc', '-createdAt']), [
      { field: 'prix', dir: 'asc' },
      { field: 'createdAt', dir: 'desc' },
    ])
    assert.deepEqual(parseSort(undefined), [{ field: 'createdAt', dir: 'desc' }])
    const docs = service.documents(site.id, 'article')
    const desc = await docs.findMany({ sort: '-prix', status: 'all' })
    assert.deepEqual(desc.items.map((i) => (i.data as { prix: number }).prix), [25, 10])
    const asc = await docs.findMany({ sort: 'prix', status: 'all' })
    assert.deepEqual(asc.items.map((i) => (i.data as { prix: number }).prix), [10, 25])
    const viaApi = await app.request('/api/v1/cms/demo/article/query', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sort: '-prix', status: 'all' }),
    })
    assert.equal(viaApi.status, 200)
    const body = (await viaApi.json()) as { items: { data: { prix: number } }[] }
    assert.deepEqual(body.items.map((i) => i.data.prix), [25, 10])
  })


  it('r\u00e9vision immuable + rollback v1 + soft-delete via l\u2019API REST', async () => {
    const { service, app, site } = await setup()
    const docs = service.documents(site.id, 'article')
    const created = await docs.create({ data: { titre: 'V1', publie: false } }, actor)
    await docs.update(created.id, { data: { titre: 'V2' } }, actor)
    const revisions = await docs.listRevisions(created.id)
    assert.equal(revisions.length, 2)
    const rolled = await docs.rollbackRevision(created.id, 1, actor)
    assert.equal((rolled.data as { titre: string }).titre, 'V1')
    assert.equal(rolled.version, 3)

    const del = await app.request(`/api/v1/cms/demo/article/${created.id}`, { method: 'DELETE' })
    assert.equal(del.status, 200)
    const gone = await docs.findOne(created.id, { status: 'all' })
    assert.equal(gone, null)
    const listRes = await app.request('/api/v1/cms/demo/article?status=all')
    assert.equal(listRes.status, 200)
  })
})
