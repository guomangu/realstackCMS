import { assert, describe, it, setup, publishRelease, snapshotOfDoc, ACTOR } from './cms-releases.support.js'
import { createScopedTokenAuth } from './cms-tenant-scope.support.js'

describe('P65 — isolation tenant des releases', () => {
  it('refuse les IDs B par A sans mutation, et garde les parcours A valides', async () => {
    const scoped = createScopedTokenAuth(['content:read', 'content:write'])
    let pagePublishes = 0
    const f = await setup(scoped.authorizer, { snapshot: async () => ({}), addItem: async () => ({}), publish: async (_id, publishDocuments) => { pagePublishes++; return publishDocuments() } })
    scoped.setSites(f.stores.sites); scoped.allowedSiteIds.push(f.site.id)
    const siteB = await f.stores.sites.create({ slug: 'tenant-b', name: 'Tenant B', defaultLocale: 'fr', locales: ['fr'] })
    await f.schemaService.createEntity(siteB.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [{ name: 'titre', label: 'Titre', fieldType: 'string', required: true }])
    const docB = await f.service.documents(siteB.id, 'article').create({ data: { titre: 'B initial' }, status: 'published', slug: 'b' }, ACTOR)
    const releaseA = await f.releases.create(f.site.id, { name: 'A', createdBy: 'test' }), releaseB = await f.releases.create(siteB.id, { name: 'B', createdBy: 'test' })
    await f.releases.addItem(releaseB.id, { docRowId: docB.id, entityUid: 'article', snapshot: await snapshotOfDoc(f.docStore, docB.id) })
    await publishRelease({ releases: f.releases, docStore: f.docStore }, releaseB.id)
    await f.service.documents(siteB.id, 'article').update(docB.id, { data: { titre: 'B current' } }, ACTOR)
    const itemB = (await f.releases.listItems(releaseB.id))[0]
    const beforeDoc = structuredClone((await f.docStore.docsByIds([docB.id]))[0]), beforeRelease = structuredClone(await f.releases.get(releaseB.id)), beforeItems = structuredClone(await f.releases.listItems(releaseB.id))
    const req = (path: string, method = 'GET', body?: unknown) => f.app.request(path, { method, headers: { authorization: `Bearer ${scoped.token}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}`)).status, 200)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseB.id}`)).status, 404)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseB.id}/items/${itemB.id}`, 'DELETE')).status, 404)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}/items/${itemB.id}`, 'DELETE')).status, 404)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseB.id}/rollback`, 'POST')).status, 404)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseB.id}/schedule`, 'POST', { scheduledAt: new Date(Date.now() + 60_000).toISOString() })).status, 404)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseB.id}`, 'DELETE')).status, 404)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}/items`, 'POST', { docRowId: docB.id, entityUid: 'article' })).status, 404)
    const corrupt = await f.releases.addItem(releaseA.id, { docRowId: docB.id, entityUid: 'article', snapshot: await snapshotOfDoc(f.docStore, docB.id) })
    const beforeReleaseA = structuredClone(await f.releases.get(releaseA.id)), beforeItemsA = structuredClone(await f.releases.listItems(releaseA.id))
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}/publish`, 'POST')).status, 409)
    assert.equal(pagePublishes, 0); assert.deepEqual(await f.releases.get(releaseA.id), beforeReleaseA); assert.deepEqual(await f.releases.listItems(releaseA.id), beforeItemsA)
    assert.deepEqual(f.enqueued, [])
    assert.deepEqual(await f.docStore.docsByIds([docB.id]), [beforeDoc]); assert.deepEqual(await f.releases.get(releaseB.id), beforeRelease); assert.deepEqual(await f.releases.listItems(releaseB.id), beforeItems)
    await f.releases.removeItem(corrupt.id)
    const own = await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}/items`, 'POST', { docRowId: f.docA.id, entityUid: 'article' })
    assert.equal(own.status, 201); const ownItem = (await own.json()) as { id: string }
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}/publish`, 'POST')).status, 200); assert.equal(pagePublishes, 1)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}/rollback`, 'POST')).status, 200)
    const releaseForDelete = await f.releases.create(f.site.id, { name: 'A delete', createdBy: 'test' })
    const ownDelete = await req(`/api/v1/admin/sites/demo/releases/${releaseForDelete.id}/items`, 'POST', { docRowId: f.docA.id, entityUid: 'article' })
    assert.equal(ownDelete.status, 201); const deleteItem = (await ownDelete.json()) as { id: string }
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseForDelete.id}/items/${deleteItem.id}`, 'DELETE')).status, 200)
    assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseForDelete.id}/schedule`, 'POST', { scheduledAt: new Date(Date.now() + 60_000).toISOString() })).status, 200)
    assert.equal(f.enqueued.length, 1); assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseA.id}`, 'DELETE')).status, 200); assert.equal((await req(`/api/v1/admin/sites/demo/releases/${releaseForDelete.id}`, 'DELETE')).status, 200)
  })
})
