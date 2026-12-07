import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, applyTarget, compileSource, matchRedirect, normalizeRedirectPath, resolveChain, validateRedirectInput, buildRobots, buildSeoMeta, RedirectDef, buildSitemap, Page, SiteDef, createMemoryRateLimiter, createRateLimiterFromEnv, createRedisRateLimiter, RATE_PROFILES, incCounter, renderPrometheus, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, SITE_INFO, red, setup } from './cms-seo.support.js'
describe('Phase 2 — robots.txt & métadonnées SEO', () => {
  it('buildRobots : disallow API/studio + sitemap ; staging tout bloqué', () => {
    const txt = buildRobots(SITE_INFO)
    assert.ok(txt.includes('Disallow: /api/'))
    assert.ok(txt.includes('Disallow: /studio'))
    assert.ok(txt.includes('Sitemap: https://demo.example.com/api/v1/render/demo/sitemap.xml'))
    const staging = buildRobots({ ...SITE_INFO, slug: 'staging-demo' })
    assert.ok(staging.includes('Disallow: /'))
    assert.ok(!staging.includes('Allow: /') || staging.indexOf('Disallow: /') > staging.indexOf('Allow: /'))
  })

  it('buildSeoMeta : article (doc) vs page, canonical préfixée, hreflang, JSON-LD', () => {
    const article = buildSeoMeta({ path: '/hello', locale: 'en', site: SITE_INFO, doc: { slug: 'hello', entityUid: 'article', data: { titre: 'Bonjour' } } })
    assert.equal(article.canonical, 'https://demo.example.com/en/hello')
    assert.equal(article.jsonLd['@type'], 'Article')
    assert.equal(article.og['og:type'], 'article')
    assert.equal(article.hreflang.length, 2)
    assert.equal(article.hreflang[1].href, 'https://demo.example.com/en/hello')
    const page = buildSeoMeta({ path: '/', site: SITE_INFO, page: { title: 'Accueil', seo: { description: 'Desc' } } })
    assert.equal(page.jsonLd['@type'], 'WebPage')
    assert.equal(page.og['og:title'], 'Accueil')
    assert.equal(page.description, 'Desc')
    assert.equal(page.twitter['twitter:card'], 'summary')
  })
})
