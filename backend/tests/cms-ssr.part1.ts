import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, renderNotFoundHtml, renderPageHtml, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, setup } from './cms-ssr.support.js'
describe('Phase 2 lot 2.1 — SSR/ISR HTML (D06)', () => {
  it('GET /s/demo/hello renvoie un HTML complet SEO (title, meta, OG, canonical, hreflang, JSON-LD, __rs-data)', async () => {
    const { app } = await setup()
    const res = await app.request('/s/demo/hello')
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type') ?? '', /text\/html/)
    const html = await res.text()
    assert.ok(html.includes('<title>Bonjour</title>'))
    assert.ok(html.includes('name="description"'))
    assert.ok(html.includes('property="og:title"'))
    assert.ok(html.includes('rel="canonical" href="https://demo.example.com/fr/hello"'))
    assert.ok(html.includes('rel="alternate" hreflang="en"'))
    assert.ok(html.includes('application/ld+json'))
    assert.ok(html.includes('"@type":"WebPage"'))
    assert.ok(html.includes('id="__rs-data"'))
    assert.ok(html.includes('<h1>Bonjour</h1>'))
    assert.ok(res.headers.get('etag'))
  })

  it('page entity_detail : contenu sémantique + JSON-LD Article', async () => {
    const { app } = await setup()
    const res = await app.request('/s/demo/article/bonjour')
    assert.equal(res.status, 200)
    const html = await res.text()
    assert.ok(html.includes('Bonjour le monde'))
    assert.ok(html.includes('"@type":"Article"'))
  })

  it('ISR : cache HTML servi, puis invalidé par tag site (re-rendu)', async () => {
    const { app, pres, tagCache, site } = await setup()
    const first = await (await app.request('/s/demo/hello')).text()
    assert.ok(first.includes('<title>Bonjour</title>'))
    await pres.pages.upsert(site.id, 'p1', { slug: 'hello', path: '/hello', title: 'Salut', status: 'published', locale: 'fr' })
    const cached = await (await app.request('/s/demo/hello')).text()
    assert.ok(cached.includes('<title>Bonjour</title>'), 'cache ISR servi tant que le tag site n\'est pas invalidé')
    await tagCache.invalidateTags([`site:${site.id}`])
    const fresh = await (await app.request('/s/demo/hello')).text()
    assert.ok(fresh.includes('<title>Salut</title>'), 'invalidation par tag → re-rendu')
  })

  it('ETag/304, redirection 301 sur /s/*, 404 HTML, préfixe de locale', async () => {
    const { app, site, redirects } = await setup()
    const res = await app.request('/s/demo/hello')
    const etag = res.headers.get('etag') as string
    const notMod = await app.request('/s/demo/hello', { headers: { 'if-none-match': etag } })
    assert.equal(notMod.status, 304)
    await redirects.create(site.id, { sourcePath: '/old', targetPath: '/hello', statusCode: 301 })
    const red = await app.request('/s/demo/old')
    assert.equal(red.status, 301)
    assert.equal(red.headers.get('location'), '/s/demo/hello')
    const nf = await app.request('/s/demo/nope')
    assert.equal(nf.status, 404)
    assert.ok((await nf.text()).includes('<title>404'))
    const en = await app.request('/s/demo/en/hello')
    assert.equal(en.status, 200)
    const html = await en.text()
    assert.ok(html.includes('href="https://demo.example.com/en/hello"'))
  })

  it('renderPageHtml/renderNotFoundHtml unitaires (échappement HTML)', () => {
    const { } = {} as never
    const fake = { site: { domain: 'x.test', defaultLocale: 'fr', locales: ['fr'], slug: 'x' }, path: '/a', page: null, entity: null, routeParams: {}, views: [], viewsData: {}, cardTemplates: [], seo: {}, etag: '"e"' } as never
    const html = renderPageHtml({ rendered: fake, locale: 'fr', payload: { a: '<b>' } })
    assert.ok(html.includes('\\u003c'))
    const nf = renderNotFoundHtml(fake, 'fr')
    assert.ok(nf.includes('404') || nf.includes('<title>'))
  })
})
