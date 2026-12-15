import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, publishRelease, rollbackRelease, snapshotOfDoc, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryReleaseStore, ACTOR, setup } from './cms-releases.support.js'
describe('Phase 3 lot 3.3 — Content Releases atomiques (D11)', () => {
  it('création + ajout d’items (snapshot) + publish atomique + rollback atomique', async () => {
    const { releases, docStore, site, docA, docB } = await setup()
    const release = await releases.create(site.id, { name: 'Lancement', createdBy: 'studio' })
    const snapA = await snapshotOfDoc(docStore, docA.id)
    const snapB = await snapshotOfDoc(docStore, docB.id)
    await releases.addItem(release.id, { docRowId: docA.id, entityUid: 'article', snapshot: snapA })
    await releases.addItem(release.id, { docRowId: docB.id, entityUid: 'article', snapshot: snapB })
    const result = await publishRelease({ releases, docStore }, release.id)
    assert.equal(result.published.length, 2)
    assert.equal(result.release.status, 'published')
    // previousSnapshot enregistrés (rollback possible)
    const items = await releases.listItems(release.id)
    assert.ok(items.every((i) => i.previousSnapshot))
    const rolled = await rollbackRelease({ releases, docStore }, release.id)
    assert.equal(rolled.status, 'rolled_back')
    // après rollback, les docs retrouvent leur snapshot précédent
    const [rowA] = await docStore.docsByIds([docA.id])
    assert.equal((rowA.data as { titre: string }).titre, 'Version A v2', 'previous = état avant publish (v2 brouillon)')
  })

  it('routes : CRUD + publish + rollback + schedule (enqueue) + preview render ?releaseId= avec token', async () => {
    const { app, stores, site, docA, enqueued, service, releases, docStore } = await setup()
    await stores.sites.update(site.id, { status: 'published' })
    const created = await app.request('/api/v1/admin/sites/demo/releases', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Campagne' }) })
    assert.equal(created.status, 201)
    const release = (await created.json()) as { id: string }
    const item = await app.request(`/api/v1/admin/sites/demo/releases/${release.id}/items`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ docRowId: docA.id, entityUid: 'article' }) })
    assert.equal(item.status, 201)
    // preview sans token → 401
    const noToken = await app.request(`/api/v1/render/demo/resolve?path=/article/a&releaseId=${release.id}`)
    assert.equal(noToken.status, 401)
    // preview avec token → brouillon de la release (snapshot = version courante v2)
    const preview = await app.request(`/api/v1/render/demo/resolve?path=/article/a&releaseId=${release.id}`, { headers: { 'x-preview-token': 'tok' } })
    assert.equal(preview.status, 200)
    const body = (await preview.json()) as { entity?: { data: { titre: string } } }
    assert.equal(body.entity?.data.titre, 'Version A v2')
    // publish via route
    const pub = await app.request(`/api/v1/admin/sites/demo/releases/${release.id}/publish`, { method: 'POST' })
    assert.equal(pub.status, 200)
    const pubBody = (await pub.json()) as { release: { status: string }; published: string[] }
    assert.equal(pubBody.release.status, 'published')
    assert.ok(pubBody.published.includes(docA.id))
    // doc publié avec le snapshot
    const after = await service.documents(site.id, 'article').findOne('a')
    assert.equal(after?.data.titre, 'Version A v2')
    // rollback
    const rb = await app.request(`/api/v1/admin/sites/demo/releases/${release.id}/rollback`, { method: 'POST' })
    assert.equal(rb.status, 200)
    // schedule → enqueue
    const sch = await app.request(`/api/v1/admin/sites/demo/releases/${release.id}/schedule`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scheduledAt: new Date(Date.now() + 60_000).toISOString() }) })
    assert.equal(sch.status, 200)
    assert.equal(enqueued.length, 1)
    assert.equal(enqueued[0].name, 'release.publish')
    // erreur : release vide → 400
    const empty = await app.request('/api/v1/admin/sites/demo/releases', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Vide' }) })
    const emptyId = ((await empty.json()) as { id: string }).id
    const empty2 = await app.request('/api/v1/admin/sites/demo/releases', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Vide 2' }) })
    const emptyId2 = ((await empty2.json()) as { id: string }).id
    await assert.rejects(publishRelease({ releases, docStore }, emptyId2), (e) => e instanceof ApiError && e.code === 'RELEASE_EMPTY')
  })
})
