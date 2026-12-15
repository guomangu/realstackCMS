import { assert, describe, it, createApp, createEventBus, buildAppConfig, signPreviewLink, verifyPreviewLink, toSdui, buildUpdatesManifest, parseExpoHeaders, selectUpdate, ExpoAppDef, ExpoReleaseDef, RenderedPage, createMemoryExpoStore, createMemoryStores, createMemoryDomainStore, appDef, releaseDef } from './cms-expo.support.js'
describe('HTTP hub Expo', () => {
  function build() {
    const m = createMemoryStores()
    const expo = createMemoryExpoStore()
    const domains = createMemoryDomainStore()
    const events = createEventBus()
    const app = createApp({ expo: { sites: m.sites, expo, domains, events, baseUrl: 'https://cms.example.com', previewSecret: 's3cret' } })
    return { app, m, expo, domains, events }
  }

  it('refuse de signer un lien de preview avec un secret de développement en production', async () => {
    const { m, expo, domains, events } = build()
    await m.sites.create({ slug: 'demo', name: 'Démo' })
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      const app = createApp({ expo: { sites: m.sites, expo, domains, events, previewSecret: 'dev-preview' } })
      const created = await app.request('/api/v1/admin/sites/demo/expo/apps', { method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug: 'myapp', name: 'My App', iosBundleId: 'ch.example.myapp', androidPackage: 'ch.example.myapp' }) })
      assert.equal(created.status, 201)
      const link = await app.request('/api/v1/admin/expo/apps/myapp/preview-link')
      assert.equal(link.status, 503)
      assert.equal(((await link.json()) as { error: { code: string } }).error.code, 'PREVIEW_DISABLED')
    } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous }
  })

  it('CRUD app + releases + rollback 1 clic + config + updates + preview-link', async () => {
    const { app, m, expo, domains, events } = build()
    await m.sites.create({ slug: 'demo', name: 'Démo' })
    const site = (await m.sites.findBySlug('demo'))!

    const created = await app.request('/api/v1/admin/sites/demo/expo/apps', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug: 'myapp', name: 'My App', iosBundleId: 'ch.example.myapp', androidPackage: 'ch.example.myapp' }),
    })
    assert.equal(created.status, 201)

    // domaine vérifié -> associé à l'app.config
    await domains.create(site.id, { hostname: 'www.demo.ch', role: 'primary', verificationToken: 'tok' })
    await domains.setDnsStatus((await domains.findByHostname('www.demo.ch'))!.id, 'verified', new Date())

    const config = await app.request('/api/v1/expo/myapp/config')
    assert.equal(config.status, 200)
    const cfg = (await config.json()) as never as { expo: { ios: { associatedDomains: string[] } } }
    assert.deepEqual(cfg.expo.ios.associatedDomains, ['applinks:www.demo.ch'])

    // releases + rollback
    const r1 = await app.request('/api/v1/admin/expo/apps/myapp/releases', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'production', runtimeVersion: '1.0.0', platform: 'all', commitSha: 'aaa' }),
    })
    assert.equal(r1.status, 201)
    const rel1 = (await r1.json()) as ExpoReleaseDef
    const r2 = await app.request('/api/v1/admin/expo/apps/myapp/releases', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'production', runtimeVersion: '1.0.0', platform: 'all', commitSha: 'bbb' }),
    })
    const rel2 = (await r2.json()) as ExpoReleaseDef
    assert.notEqual(rel1.id, rel2.id)

    const eventsSeen: string[] = []
    events.on('expo.release.published', (e) => eventsSeen.push(e.type))

    const rb = await app.request(`/api/v1/admin/expo/apps/myapp/releases/${rel1.id}/rollback`, { method: 'POST' })
    assert.equal(rb.status, 200)
    assert.equal(((await rb.json()) as ExpoReleaseDef).id, rel1.id)
    assert.equal((await expo.findActiveRelease('app1' in expo ? '' : (await expo.findAppBySlug(site.id, 'myapp'))!.id, {}))?.id, rel1.id)
    assert.deepEqual(eventsSeen, ['expo.release.published'])

    // updates protocol : manifeste pour une update inconnue, 304 si à jour, 204 si rien
    const upd = await app.request('/api/v1/expo/myapp/updates', { headers: { 'expo-platform': 'ios', 'expo-runtime-version': '1.0.0', 'expo-channel-name': 'production', 'expo-current-update-id': 'ancienne' } })
    assert.equal(upd.status, 200)
    assert.equal(upd.headers.get('expo-served-by'), 'realstack-cms')
    const manifest = (await upd.json()) as never as { id: string; launchAsset: { url: string } }
    assert.equal(manifest.id, rel1.id)
    assert.match(manifest.launchAsset.url, /^https:\/\/cms\.example\.com\/api\/v1\/media\//)

    const same = await app.request('/api/v1/expo/myapp/updates', { headers: { 'expo-current-update-id': rel1.id } })
    assert.equal(same.status, 304)

    // preview link signé
    const link = await app.request('/api/v1/admin/expo/apps/myapp/preview-link')
    const linkBody = (await link.json()) as { url: string }
    assert.ok(verifyPreviewLink(linkBody.url, 'myapp', 'demo', 's3cret'))

    assert.equal((await app.request('/api/v1/expo/inconnu/config')).status, 404)
  })
})
