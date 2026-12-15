import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, validateCardTemplate, extractPopulateFromCard, executeView, matchPath, resolvePath, buildSitemap, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, ActorContext, DocumentEnvelope, CardTemplate, actor, setup, cardOf, seedCards } from './cms-cards-render.support.js'
describe('Phase 3 — vues, pages, render', () => {
  it('executeView fusionne query_config + filtres exposés (rejette un filtre non exposé)', async () => {
    const { pres, service, site } = await setup()
    const cat = await service.documents(site.id, 'categorie').create({ data: { nom: 'Patrimoine' } }, actor)
    const art = await service.documents(site.id, 'article').create({ data: { titre: 'A', publie: true }, relations: { categorie: cat.id } }, actor)
    await service.documents(site.id, 'article').publish(art.id, {}, actor)
    const view = await pres.views.upsert(site.id, {
      uid: 'actus', name: 'Actus', entityUid: 'article', cardTemplateUid: 'card-article',
      queryConfig: { sort: 'createdAt:desc', limit: 10 },
      exposedFilters: [{ field: 'publie', type: 'boolean' }],
      displayMode: 'grid',
    })
    const page = await executeView(view, { filters: { publie: true } }, service.documents(site.id, 'article'))
    assert.equal(page.items.length, 1)
    await assert.rejects(
      () => executeView(view, { filters: { titre: { $eq: 'A' } } }, service.documents(site.id, 'article')),
      (err: unknown) => (err as { code: string }).code === 'INVALID_QUERY_FIELD'
    )
  })

  it('matchPath supporte les chemins statiques et paramétrés', () => {
    assert.deepEqual(matchPath('/blog/:slug', '/blog/mon-article'), { slug: 'mon-article' })
    assert.equal(matchPath('/blog/:slug', '/blog'), null)
    assert.deepEqual(matchPath('/', '/'), {})
  })

  it('resolve: page statique, entity_detail, alias 301, ETag/304, sitemap.xml', async () => {
    const { stores, pres, service, app, site } = await setup()
    await stores.sites.update(site.id, { status: 'published' })
    await seedCards(pres, site.id)
    const cat = await service.documents(site.id, 'categorie').create({ data: { nom: 'Patrimoine' } }, actor)
    const art = await service.documents(site.id, 'article').create({ data: { titre: 'Petite Venise', publie: true }, relations: { categorie: cat.id } }, actor)
    await service.documents(site.id, 'article').publish(art.id, {}, actor)
    await pres.views.upsert(site.id, { uid: 'liste', name: 'Liste', entityUid: 'article', cardTemplateUid: 'card-article', queryConfig: { status: 'published' }, displayMode: 'grid' })
    await pres.pages.upsert(site.id, null, { slug: 'accueil', path: '/', title: 'Accueil', status: 'published', blocks: [{ type: 'view', viewUid: 'liste' }] })
    await pres.pages.upsert(site.id, null, { slug: 'article-detail', path: '/articles/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published' })
    await pres.aliases.create({ siteId: site.id, sourcePath: '/old', targetPath: '/', httpCode: 301 })

    const home = await app.request('/api/v1/render/demo/resolve?path=/')
    assert.equal(home.status, 200)
    const homeJson = (await home.json()) as { page: { id: string }; viewsData: Record<string, { items: DocumentEnvelope[] }>; etag: string }
    assert.ok(homeJson.page.id)
    assert.equal(homeJson.viewsData.liste.items.length, 1)
    const etag = home.headers.get('etag')
    assert.equal(etag, homeJson.etag)
    const notModified = await app.request('/api/v1/render/demo/resolve?path=/', { headers: { 'if-none-match': etag! } })
    assert.equal(notModified.status, 304)

    const detail = await app.request('/api/v1/render/demo/resolve?path=/articles/petite-venise')
    assert.equal(detail.status, 200)
    const detailJson = (await detail.json()) as { entity: DocumentEnvelope | null; routeParams: { slug: string } }
    assert.equal(detailJson.routeParams.slug, 'petite-venise')
    assert.equal(detailJson.entity?.id, art.id)

    const redirect = await app.request('/api/v1/render/demo/resolve?path=/old')
    assert.equal(redirect.status, 301)
    assert.equal(redirect.headers.get('location'), '/')

    const sitemap = await app.request('/api/v1/render/demo/sitemap.xml')
    assert.equal(sitemap.status, 200)
    const xml = await sitemap.text()
    assert.ok(xml.includes('<urlset'))
    assert.ok(xml.includes('https://demo.example/'))
    assert.ok(!xml.includes(':slug'), 'les patterns paramétrés sont exclus du sitemap')
    assert.ok(buildSitemap({ ...site, domain: null }, []).includes('<urlset'))
  })
})
