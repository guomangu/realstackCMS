import { assert, describe, it, createApp, createEventBus, buildAppConfig, signPreviewLink, verifyPreviewLink, toSdui, buildUpdatesManifest, parseExpoHeaders, selectUpdate, ExpoAppDef, ExpoReleaseDef, RenderedPage, createMemoryExpoStore, createMemoryStores, createMemoryDomainStore, appDef, releaseDef } from './cms-expo.support.js'
describe('SDUI (sérialiseur déclaratif Expo)', () => {
  const rendered = {
    site: { id: 's1', slug: 'demo', name: 'Démo' },
    path: '/',
    page: {
      id: 'p1', siteId: 's1', slug: 'home', path: '/', title: 'Accueil', pageKind: 'static', boundEntityUid: null,
      blocks: [
        { type: 'hero', title: 'Bienvenue', text: 'Hello' },
        { type: 'view', viewUid: 'actus', title: 'Actus' },
        { type: 'richtext', text: '...', platforms: ['web'] } as never,
      ],
      seo: { title: 'Accueil' }, status: 'published', locale: 'fr', version: 1,
    },
    entity: null,
    routeParams: {},
    views: [{ uid: 'actus', displayMode: 'map', name: 'Carte', cardTemplateUid: 'c1', layoutConfig: {}, cacheTtlSec: 60 }],
    viewsData: { actus: { items: [{ id: 'd1' }], total: 1, limit: 50, offset: 0 } },
    cardTemplates: [],
    seo: { title: 'Accueil' },
    etag: '"x"',
  } as unknown as RenderedPage

  it('sérialise en arbre Screen avec composants natifs et filtre platforms', () => {
    const tree = toSdui(rendered, ['ios', 'android'])
    assert.equal(tree.type, 'Screen')
    assert.equal(tree.props.title, 'Accueil')
    const types = tree.children!.map((n) => n.type)
    assert.deepEqual(types, ['HeroCard', 'MapView']) // le bloc richtext réservé au web est masqué sur mobile
    assert.equal(tree.children![1].props.items.length, 1)
    const webTree = toSdui(rendered, ['web'])
    assert.deepEqual(webTree.children!.map((n) => n.type), ['HeroCard', 'MapView', 'RichText'])
  })
})
