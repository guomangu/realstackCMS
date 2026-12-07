import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, enabledLocalesOf, isLocaleEnabled, localeFallbackChain, localePrefixPath, resolveRequestLocale, splitLocalePrefix, buildTranslatedData, translateDocumentDraft, callMcpTool, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, SITE, ACTOR, setup } from './cms-i18n.support.js'
describe('Chantier 8 — route REST translate', () => {
  it('POST /translate crée un brouillon en locale cible (201), 400 si locale non activée', async () => {
    const ctx = await setup()
    const src = await ctx.service.documents(ctx.site.id, 'article').create({ data: { titre: 'Bonjour', sku: 'S' }, locale: 'fr', status: 'published', slug: 'b' }, ACTOR)
    const app = createApp({ i18n: { sites: ctx.stores.sites, service: ctx.service, docStore: ctx.docStore, registry: ctx.registry, events: ctx.events } })
    const ok = await app.request(`/api/v1/cms/demo/article/${src.id}/translate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ targetLocale: 'en', translations: { titre: 'Hello' } }),
    })
    assert.equal(ok.status, 201)
    const draft = (await ok.json()) as { locale: string; status: string; data: Record<string, unknown> }
    assert.equal(draft.locale, 'en')
    assert.equal(draft.status, 'draft')
    assert.equal(draft.data.titre, 'Hello')
    const bad = await app.request(`/api/v1/cms/demo/article/${src.id}/translate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ targetLocale: 'de' }),
    })
    assert.equal(bad.status, 400)
  })
})
