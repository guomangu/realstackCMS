import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, enabledLocalesOf, isLocaleEnabled, localeFallbackChain, localePrefixPath, resolveRequestLocale, splitLocalePrefix, buildTranslatedData, translateDocumentDraft, callMcpTool, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, SITE, ACTOR, setup } from './cms-i18n.support.js'
describe('Chantier 8 — service de locales', () => {
  it('locales activées, chaîne de fallback (cycle coupé), préfixe de route', () => {
    assert.deepEqual(enabledLocalesOf(SITE), ['fr', 'en', 'fr-CH'])
    assert.ok(isLocaleEnabled(SITE, 'en'))
    assert.ok(!isLocaleEnabled(SITE, 'de'))
    assert.deepEqual(localeFallbackChain(SITE, 'fr-CH'), ['fr'])
    assert.deepEqual(localeFallbackChain(SITE, 'en'), ['fr'])
    assert.deepEqual(localeFallbackChain(SITE, 'fr'), [])
    assert.equal(resolveRequestLocale(SITE, 'en'), 'en')
    assert.equal(resolveRequestLocale(SITE, 'de'), 'fr')
    assert.equal(resolveRequestLocale(SITE, null), 'fr')
    assert.deepEqual(splitLocalePrefix(SITE, '/fr-CH/blog/x'), { locale: 'fr-CH', restPath: '/blog/x' })
    assert.deepEqual(splitLocalePrefix(SITE, '/blog/x'), { locale: null, restPath: '/blog/x' })
    assert.deepEqual(splitLocalePrefix(SITE, '/'), { locale: null, restPath: '/' })
    assert.equal(localePrefixPath('en', '/hello'), '/en/hello')
    const cyclic = { defaultLocale: 'fr', locales: ['fr', 'en'], localeFallback: { fr: 'en', en: 'fr' } }
    assert.deepEqual(localeFallbackChain(cyclic, 'fr'), ['en'])
  })
})
