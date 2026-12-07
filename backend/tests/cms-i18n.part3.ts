import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, enabledLocalesOf, isLocaleEnabled, localeFallbackChain, localePrefixPath, resolveRequestLocale, splitLocalePrefix, buildTranslatedData, translateDocumentDraft, callMcpTool, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, SITE, ACTOR, setup } from './cms-i18n.support.js'
describe('Chantier 8 — traduction (MCP cms_translate_document_blueprint)', () => {
  it('buildTranslatedData : localisés remplacés, non localisés partagés', async () => {
    const { registry, site } = await setup()
    const entity = await registry.entity(site.id, 'article')
    const data = buildTranslatedData(entity, { titre: 'Bonjour', sku: 'SKU-1' }, { titre: 'Hello' })
    assert.deepEqual(data, { titre: 'Hello', sku: 'SKU-1' })
  })

  it('translateDocumentDraft crée un brouillon en locale cible + émet document.translated', async () => {
    const { stores, docStore, registry, events, service, site } = await setup()
    const src = await service.documents(site.id, 'article').create({ data: { titre: 'Bonjour', sku: 'SKU-1' }, locale: 'fr', status: 'published', slug: 'bonjour' }, ACTOR)
    const seen: string[] = []
    events.on('document.translated', (e) => void seen.push(e.type))
    const draft = await translateDocumentDraft({ sites: stores.sites, docStore, registry, events }, site, { entityUid: 'article', documentId: src.id, targetLocale: 'en', translations: { titre: 'Hello' } }, ACTOR)
    assert.equal(draft.locale, 'en')
    assert.equal(draft.status, 'draft')
    assert.equal(draft.data.titre, 'Hello')
    assert.equal(draft.data.sku, 'SKU-1')
    assert.equal(draft.slug, 'bonjour-en')
    assert.deepEqual(seen, ['document.translated'])
    await assert.rejects(
      () => translateDocumentDraft({ sites: stores.sites, docStore, registry }, site, { entityUid: 'article', documentId: src.id, targetLocale: 'de' }, ACTOR),
      (e: unknown) => e instanceof ApiError && e.code === 'LOCALE_NOT_ENABLED'
    )
  })

  it('appel via callMcpTool (outil enregistré)', async () => {
    const { stores, pres, ai, docStore, registry, events, service, site } = await setup()
    const src = await service.documents(site.id, 'article').create({ data: { titre: 'Salut', sku: 'S-9' }, locale: 'fr', status: 'published', slug: 'salut' }, ACTOR)
    const out = (await callMcpTool(
      { sites: stores.sites, registry, cards: pres.cards, views: pres.views, pages: pres.pages, docStore, entities: stores.entities, fields: stores.fields, snapshots: ai.snapshots, audit: ai.audit, tagCache: createMemoryTagCache(), events },
      'cms_translate_document_blueprint',
      { siteSlug: 'demo', entityUid: 'article', documentId: src.id, targetLocale: 'en', translations: { titre: 'Hi' } }
    )) as { locale: string; status: string; data: Record<string, unknown> }
    assert.equal(out.locale, 'en')
    assert.equal(out.status, 'draft')
    assert.equal(out.data.titre, 'Hi')
    assert.equal(out.data.sku, 'S-9')
  })
})
