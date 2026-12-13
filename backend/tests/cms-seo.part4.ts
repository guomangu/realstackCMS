import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, applyTarget, compileSource, matchRedirect, normalizeRedirectPath, resolveChain, validateRedirectInput, buildRobots, buildSeoMeta, RedirectDef, buildSitemap, Page, SiteDef, createMemoryRateLimiter, createRateLimiterFromEnv, createRedisRateLimiter, RATE_PROFILES, incCounter, renderPrometheus, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, SITE_INFO, red, setup } from './cms-seo.support.js'
describe('Phase 2 — rate-limit v2 & métriques Prometheus', () => {
  it('mémoire : fenêtre glissante puis blocage avec retryAfterSec ; env sans REDIS_URL → mémoire', async () => {
    const rl = createMemoryRateLimiter({ windowMs: 60_000, max: 2 })
    assert.equal((await rl.check('k')).allowed, true)
    assert.equal((await rl.check('k')).allowed, true)
    const third = await rl.check('k')
    assert.equal(third.allowed, false)
    assert.equal(third.retryAfterSec >= 1, true)
    const fromEnv = createRateLimiterFromEnv({ windowMs: 1000, max: 1 }, {})
    assert.equal((await fromEnv.check('x')).allowed, true)
    assert.equal((await fromEnv.check('x')).allowed, false)
    assert.ok(RATE_PROFILES.auth.max < RATE_PROFILES.admin.max)
  })

  it('redis (Lua) via client factice + profils', async () => {
    const calls: unknown[][] = []
    const fake = { eval: async (...args: unknown[]) => (calls.push(args), [1, 4, 0]) }
    const rl = createRedisRateLimiter({ windowMs: 1000, max: 5 }, fake)
    const res = await rl.check('ip-1')
    assert.equal(res.allowed, true)
    assert.equal(res.remaining, 4)
    assert.ok(String(calls[0]?.[2]).startsWith('ratelimit:'))
    const blocked = createRedisRateLimiter({ windowMs: 1000, max: 5 }, { eval: async () => [0, 0, 7] })
    const out = await blocked.check('ip-1')
    assert.equal(out.allowed, false)
    assert.equal(out.remaining, 0)
    assert.equal(out.retryAfterSec, 7)
  })

  it('métriques : compteur + rendu Prometheus', () => {
    incCounter('cms_test_counter', 'Compteur de test', 'site', 'demo')
    const out = renderPrometheus()
    assert.ok(out.includes('# TYPE cms_test_counter counter'))
    assert.ok(out.includes('cms_test_counter{site=demo} 1'))
    assert.ok(out.includes('process_uptime_seconds'))
  })
})
