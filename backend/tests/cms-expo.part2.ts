import { assert, describe, it, createApp, createEventBus, buildAppConfig, signPreviewLink, verifyPreviewLink, toSdui, buildUpdatesManifest, parseExpoHeaders, selectUpdate, ExpoAppDef, ExpoReleaseDef, RenderedPage, createMemoryExpoStore, createMemoryStores, createMemoryDomainStore, appDef, releaseDef } from './cms-expo.support.js'
describe('protocole Expo Updates', () => {
  it('parse les en-têtes standard et sélectionne la bonne réponse', () => {
    const h = parseExpoHeaders({
      'expo-platform': 'ios',
      'expo-runtime-version': '1.0.0',
      'expo-channel-name': 'production',
      'expo-current-update-id': 'rel0',
    })
    assert.deepEqual(h, { platform: 'ios', runtimeVersion: '1.0.0', channel: 'production', currentUpdateId: 'rel0', protocolVersion: '0' })
    assert.equal(selectUpdate('relX', releaseDef()).kind, 'manifest')
    assert.equal((selectUpdate('relX', releaseDef()) as { release: ExpoReleaseDef }).release.id, 'rel1')
    assert.equal(selectUpdate('rel1', releaseDef({ id: 'rel1' })).kind, 'not-modified')
    assert.equal(selectUpdate(null, null).kind, 'no-update')
  })

  it('manifeste conforme : launchAsset + assets + extra, URL de bundle servie par le CMS', () => {
    const manifest = buildUpdatesManifest(releaseDef(), 'myapp', 'https://cms.example.com') as never as {
      id: string
      runtimeVersion: string
      launchAsset: { url: string }
      assets: { url: string }[]
      extra: { channel: string }
    }
    assert.equal(manifest.runtimeVersion, '1.0.0')
    assert.equal(manifest.launchAsset.url, 'https://cms.example.com/api/v1/media/media-uuid-1')
    assert.equal(manifest.assets[0].url, 'https://cms.example.com/api/v1/media/icon.png')
    assert.equal(manifest.extra.channel, 'production')
  })
})
