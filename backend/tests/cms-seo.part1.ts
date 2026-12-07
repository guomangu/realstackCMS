import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, applyTarget, compileSource, matchRedirect, normalizeRedirectPath, resolveChain, validateRedirectInput, buildRobots, buildSeoMeta, RedirectDef, buildSitemap, Page, SiteDef, createMemoryRateLimiter, createRateLimiterFromEnv, createRedisRateLimiter, RATE_PROFILES, incCounter, renderPrometheus, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, SITE_INFO, red, setup } from './cms-seo.support.js'
describe('Phase 2 — redirect-service (unitaire)', () => {
  it('normalizeRedirectPath + compileSource (exact, wildcard, regex) + applyTarget', () => {
    assert.equal(normalizeRedirectPath('blog/x/'), '/blog/x')
    assert.equal(normalizeRedirectPath('/'), '/')
    assert.equal(normalizeRedirectPath('a'), '/a')
    assert.ok(compileSource('/blog/*', false).test('/blog/2024/x'))
    assert.ok(!compileSource('/blog/*', false).test('/other'))
    assert.ok(compileSource('^/old-(\\d+)$', true).test('/old-42'))
    const m = compileSource('/blog/*', false).exec('/blog/2024/x')!
    assert.equal(applyTarget('/news/*', m), '/news/2024/x')
  })

  it('matchRedirect : exact prioritaire, wildcard, 410', () => {
    const list = [red('/blog/*', '/news/*'), red('/blog/a', '/exact'), red('/gone', '', 410)]
    assert.equal(matchRedirect(list, '/blog/a')?.target, '/exact')
    assert.equal(matchRedirect(list, '/blog/b')?.target, '/news/b')
    const gone = matchRedirect(list, '/gone')
    assert.equal(gone?.redirect.statusCode, 410)
    assert.equal(gone?.target, '')
    assert.equal(matchRedirect(list, '/nope'), null)
  })

  it('resolveChain : chaîne A→B→final, boucle → 508, 410, compteur de hits', async () => {
    const store = createMemoryRedirectStore()
    await store.create('s1', { sourcePath: '/a', targetPath: '/b', statusCode: 301 })
    await store.create('s1', { sourcePath: '/b', targetPath: '/final', statusCode: 302 })
    const chain = await resolveChain(store, 's1', '/a')
    assert.deepEqual(chain, { statusCode: 302, target: '/final', hops: 2 })
    assert.equal((await store.listBySite('s1')).find((r) => r.sourcePath === '/a')?.hitCount, 1)
    await store.create('s1', { sourcePath: '/loop', targetPath: '/loop', statusCode: 301 })
    await assert.rejects(resolveChain(store, 's1', '/loop'), (e) => e instanceof ApiError && e.status === 508 && e.code === 'REDIRECT_LOOP')
    await store.create('s1', { sourcePath: '/gone', targetPath: '/x', statusCode: 410 })
    assert.deepEqual(await resolveChain(store, 's1', '/gone'), { statusCode: 410, target: '', hops: 0 })
    assert.equal(await resolveChain(store, 's1', '/unknown'), null)
  })

  it('validateRedirectInput : statut et chemins requis', () => {
    assert.throws(() => validateRedirectInput({ sourcePath: '/a', targetPath: '/b', statusCode: 200 }), (e) => e instanceof ApiError && e.status === 400)
    assert.throws(() => validateRedirectInput({ sourcePath: ' ', targetPath: '/b', statusCode: 301 }), (e) => e instanceof ApiError && e.status === 400)
    validateRedirectInput({ sourcePath: '/a', targetPath: '/b', statusCode: 308 })
  })
})
