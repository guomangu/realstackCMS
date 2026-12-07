import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, assertTransition, canTransition, scopeForTransition, clampLockTtl, diffData, createMemoryStores, createMemoryDocStore, createMemoryLockStore, ACTOR, setup } from './cms-collaboration.support.js'
describe('Chantier 9 — verrous souples + présence', () => {
  it('acquire 201, conflit 409 (autre user), heartbeat, release, presence', async () => {
    const { service, site, locks, app } = await setup()
    const doc = await service.documents(site.id, 'article').create({ data: { titre: 'A' }, status: 'draft', slug: 'a' }, ACTOR)

    const l1 = await app.request(`/api/v1/cms/demo/article/${doc.id}/lock`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    assert.equal(l1.status, 201)
    const lock = (await l1.json()) as { userId: string; expiresAt: string }
    assert.equal(lock.userId, 'dev')
    assert.ok(new Date(lock.expiresAt).getTime() > Date.now() + 25_000)

    await assert.rejects(
      () => locks.acquire({ docRowId: doc.id, siteId: site.id, userId: 'u2', displayName: 'u2', ttlSec: 30 }),
      (e: unknown) => e instanceof ApiError && e.code === 'LOCK_HELD'
    )
    assert.equal(await locks.heartbeat(doc.id, 'u2', 30), null)
    const hb = await locks.heartbeat(doc.id, 'dev', 60)
    assert.ok(hb && new Date(hb.expiresAt).getTime() > Date.now() + 55_000)

    const hbRoute = await app.request(`/api/v1/cms/demo/article/${doc.id}/lock/heartbeat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    assert.equal(hbRoute.status, 200)

    const pres = await app.request('/api/v1/collaboration/demo/presence')
    assert.equal(pres.status, 200)
    assert.equal(((await pres.json()) as { locks: unknown[] }).locks.length, 1)

    const del = await app.request(`/api/v1/cms/demo/article/${doc.id}/lock`, { method: 'DELETE' })
    assert.deepEqual(await del.json(), { released: true })
    assert.equal((await locks.getActive(doc.id)), null)
  })
})
