import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, toSdui, SduiNode, rsSourceOf, RenderedPage, ApiError, ActorContext, Authorizer, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, ACTOR, collectSources, fakeRendered } from './cms-sdui-sourcemap.support.js'
describe('Phase 4 lot 4.1 — source maps SDUI (D10)', () => {
  it('rsSourceOf : entityUid:docId:field:locale', () => {
    assert.equal(rsSourceOf({ entityUid: 'article', docId: 'd1', locale: 'fr' }, 'titre'), 'article:d1:titre:fr')
  })

  it('toSdui sans sourceMap : aucun data-rs-source', () => {
    const tree = toSdui(fakeRendered(), ['ios'])
    assert.deepEqual(collectSources(tree), [])
  })

  it('toSdui avec sourceMap : marqueurs sur DetailBlock + champs du document', () => {
    const tree = toSdui(fakeRendered(), ['ios'], { sourceMap: true })
    const sources = collectSources(tree)
    assert.ok(sources.includes('article:doc-1::fr'), 'bloc entity_detail marqué (champ vide)')
    assert.ok(sources.includes('article:doc-1:contenu:fr'), 'champ richtext marqué')
  })

  it('route : sourceMap=1 → 401 sans token, 200 + marqueurs avec x-preview-token', async () => {
    const stores = createMemoryStores()
    const pres = createMemoryPresentationStores()
    const docStore = createMemoryDocStore()
    const events = createEventBus()
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
    const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    const service = createDocumentService({ store: docStore, registry, tagCache: createMemoryTagCache(), events })
    const site = await stores.sites.create({ slug: 'demo', name: 'Démo', status: 'published', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr'] })
    await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
      { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
      { name: 'contenu', label: 'Contenu', fieldType: 'richtext' },
    ])
    await pres.pages.upsert(site.id, 'p', { slug: 'article', path: '/article/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published', locale: 'fr', blocks: [{ type: 'entity_detail', entityUid: 'article' }] })
    const doc = await service.documents(site.id, 'article').create({ data: { titre: 'Château', contenu: { type: 'doc', version: 1, nodes: [{ type: 'paragraph', children: [{ type: 'text', text: 'Hello' }] }] } }, status: 'published', slug: 'a' }, ACTOR)
    const strictAuthorizer: Authorizer = {
      authorize: async (c, scope) => {
        if (c.req.header('authorization') !== 'Bearer user-ok') throw new ApiError(401, 'UNAUTHORIZED', 'Auth requise.')
        if (scope !== 'content:read') throw new ApiError(403, 'FORBIDDEN', 'Scope insuffisant.')
        return { type: 'user', id: 'u1', scopes: ['content:read'] }
      },
    }
    const app = createApp({
      authorizer: strictAuthorizer,
      render: {
        sites: stores.sites, pages: pres.pages, aliases: pres.aliases, views: pres.views, cards: pres.cards, registry,
        documents: (s, u) => service.documents(s, u), service, previewToken: 'tok',
      },
    })
    const base = '/api/v1/render/demo/resolve?path=/article/a&target=expo'
    const noToken = await app.request(`${base}&sourceMap=1`)
    assert.equal(noToken.status, 401)
    const off = await app.request(`${base}&sourceMap=0`, { headers: { 'x-preview-token': 'tok' } })
    assert.equal(off.status, 200)
    assert.deepEqual(collectSources((await off.json()) as SduiNode), [], 'sourceMap=0 : aucun marqueur')
    const on = await app.request(`${base}&sourceMap=1`, { headers: { 'x-preview-token': 'tok' } })
    assert.equal(on.status, 200)
    const sources = collectSources((await on.json()) as SduiNode)
    assert.ok(sources.includes(`article:${doc.id}::fr`), 'bloc entity_detail marqué')
    assert.ok(sources.includes(`article:${doc.id}:contenu:fr`), 'champ richtext marqué')
    const bearer = await app.request(`${base}&sourceMap=1`, { headers: { authorization: 'Bearer user-ok' } })
    assert.equal(bearer.status, 200, 'sourceMap aussi ouvert à une session content:read valide')
  })
})
