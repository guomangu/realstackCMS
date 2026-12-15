import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, enabledLocalesOf, isLocaleEnabled, localeFallbackChain, localePrefixPath, resolveRequestLocale, splitLocalePrefix, buildTranslatedData, translateDocumentDraft, callMcpTool, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, SITE, ACTOR, setup } from './cms-i18n.support.js'
describe('Chantier 8 — routage par préfixe de locale', () => {
  it('render resolve : /en/hello, ?locale=en et défaut fr', async () => {
    const { app, stores, site } = await setup()
    await stores.sites.update(site.id, { status: 'published' })
    const def = await app.request('/api/v1/render/demo/resolve?path=/hello')
    assert.equal(def.status, 200)
    assert.equal(((await def.json()) as { page: { title: string } }).page.title, 'Bonjour')
    const prefixed = await app.request('/api/v1/render/demo/resolve?path=/en/hello')
    assert.equal(prefixed.status, 200)
    assert.equal(((await prefixed.json()) as { page: { title: string } }).page.title, 'Hello')
    const explicit = await app.request('/api/v1/render/demo/resolve?path=/hello&locale=en')
    assert.equal(((await explicit.json()) as { page: { title: string } }).page.title, 'Hello')
  })

  it('findOne repli sur la chaîne de fallback (en -> fr), locale non activée -> null', async () => {
    const { service, site } = await setup()
    await service.documents(site.id, 'article').create({ data: { titre: 'Unique FR', sku: 'X' }, locale: 'fr', status: 'published', slug: 'uniq' }, ACTOR)
    const en = await service.documents(site.id, 'article').findOne('uniq', { locale: 'en' })
    assert.ok(en)
    assert.equal(en.locale, 'fr')
    const de = await service.documents(site.id, 'article').findOne('uniq', { locale: 'de' })
    assert.equal(de, null)
  })
})
