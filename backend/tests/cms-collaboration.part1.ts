import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, assertTransition, canTransition, scopeForTransition, clampLockTtl, diffData, createMemoryStores, createMemoryDocStore, createMemoryLockStore, ACTOR, setup } from './cms-collaboration.support.js'
describe('Chantier 9 — workflow de statuts', () => {
  it('matrice de transitions + scope RBAC + clamp TTL', () => {
    assert.ok(canTransition('draft', 'in_review'))
    assert.ok(canTransition('in_review', 'approved'))
    assert.ok(canTransition('approved', 'published'))
    assert.ok(!canTransition('published', 'in_review'))
    assert.equal(scopeForTransition('published'), 'content:publish')
    assert.equal(scopeForTransition('approved'), 'content:review')
    assert.equal(scopeForTransition('draft'), 'content:write')
    assert.throws(() => assertTransition('published', 'in_review'), (e: unknown) => e instanceof ApiError && e.code === 'WORKFLOW_INVALID')
    assert.equal(clampLockTtl(undefined), 30)
    assert.equal(clampLockTtl(999), 120)
    assert.equal(clampLockTtl(1), 5)
  })

  it('route transition : draft -> in_review -> published, transition invalide 409, événement émis', async () => {
    const { service, site, events, app } = await setup()
    const doc = await service.documents(site.id, 'article').create({ data: { titre: 'A', sku: 'S1' }, status: 'draft', slug: 'a' }, ACTOR)
    const seen: string[] = []
    events.on('document.transitioned', (e) => void seen.push(e.type))

    const r1 = await app.request(`/api/v1/cms/demo/article/${doc.id}/transition`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: 'in_review' }) })
    assert.equal(r1.status, 200)
    assert.equal(((await r1.json()) as { status: string }).status, 'in_review')

    const r2 = await app.request(`/api/v1/cms/demo/article/${doc.id}/transition`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: 'published' }) })
    assert.equal(r2.status, 200)
    assert.equal(((await r2.json()) as { status: string }).status, 'published')

    const bad = await app.request(`/api/v1/cms/demo/article/${doc.id}/transition`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: 'in_review' }) })
    assert.equal(bad.status, 409)
    assert.deepEqual(seen, ['document.transitioned', 'document.transitioned'])
  })
})
