import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, applyTarget, compileSource, matchRedirect, normalizeRedirectPath, resolveChain, validateRedirectInput, buildRobots, buildSeoMeta, RedirectDef, buildSitemap, Page, SiteDef, createMemoryRateLimiter, createRateLimiterFromEnv, createRedisRateLimiter, RATE_PROFILES, incCounter, renderPrometheus, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, SITE_INFO, red, setup } from './cms-seo.support.js'
describe('Phase 2 — sitemap hreflang', () => {
  const site = { domain: 'demo.example.com' } as unknown as SiteDef
  const pages = [
    { path: '/a', status: 'published' },
    { path: '/b', status: 'draft' },
  ] as unknown as Page[]
  const hreflangFor = (path: string) => [
    { locale: 'fr', href: `https://demo.example.com${path}` },
    { locale: 'en', href: `https://demo.example.com/en${path}` },
  ]

  it('avec hreflangFor : xmlns:xhtml + xhtml:link, brouillon exclu', () => {
    const xml = buildSitemap(site, pages, [], hreflangFor)
    assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'))
    assert.ok(xml.includes('<xhtml:link rel="alternate" hreflang="en" href="https://demo.example.com/en/a"/>'))
    assert.ok(xml.includes('<loc>https://demo.example.com/a</loc>'))
    assert.ok(!xml.includes('/b'))
  })

  it('sans hreflangFor : pas de xhtml', () => {
    const xml = buildSitemap(site, pages)
    assert.ok(!xml.includes('xhtml'))
    assert.ok(xml.includes('<loc>https://demo.example.com/a</loc>'))
  })
})
