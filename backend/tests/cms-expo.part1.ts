import { assert, describe, it, createApp, createEventBus, buildAppConfig, signPreviewLink, verifyPreviewLink, toSdui, buildUpdatesManifest, parseExpoHeaders, selectUpdate, ExpoAppDef, ExpoReleaseDef, RenderedPage, createMemoryExpoStore, createMemoryStores, createMemoryDomainStore, appDef, releaseDef } from './cms-expo.support.js'
describe('expo-service (config + preview link)', () => {
  it('buildAppConfig : bundle ids + associatedDomains des domaines vérifiés', () => {
    const config = buildAppConfig(appDef(), 'demo', ['www.demo.ch', 'demo.ch']) as never as {
      expo: { ios: { bundleIdentifier: string; associatedDomains: string[] }; android: { package: string; intentFilters: { data: { host: string }[] }[] } }
    }
    assert.equal(config.expo.ios.bundleIdentifier, 'ch.example.myapp')
    assert.deepEqual(config.expo.ios.associatedDomains, ['applinks:www.demo.ch', 'applinks:demo.ch'])
    assert.equal(config.expo.android.package, 'ch.example.myapp')
    assert.equal(config.expo.android.intentFilters[0].data[0].host, 'www.demo.ch')
  })

  it('preview link signé : vérifié OK, expire, mauvaise signature refusée', () => {
    const now = 1_800_000_000_000
    const link = signPreviewLink('myapp', 'demo', 'secret', 600, now)
    assert.ok(verifyPreviewLink(link, 'myapp', 'demo', 'secret', now + 1000))
    assert.equal(verifyPreviewLink(link, 'myapp', 'demo', 'secret', now + 601_000), false) // expiré
    assert.equal(verifyPreviewLink(link, 'myapp', 'demo', 'autre', now + 1000), false)
    assert.equal(verifyPreviewLink('myapp://preview?site=demo&app=myapp&exp=9999999999&sig=bad', 'myapp', 'demo', 'secret', now), false)
  })
})
