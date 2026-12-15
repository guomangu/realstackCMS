import test from 'node:test'
import assert from 'node:assert/strict'
import configTools from '../../frontend/scripts/site-build-config.cjs'

const valid = {
  siteSlug: 'mon-site', name: 'Mon site', apiOrigin: 'https://api.example.com',
  iosBundleIdentifier: 'com.example.monsite', androidPackage: 'com.example.monsite',
}

test('accepte une configuration publique de site', () => {
  const result = configTools.validateSiteBuild(valid)
  for (const [key, value] of Object.entries(valid)) assert.equal(result[key], value)
})

test('refuse les identifiants, slugs et noms invalides', () => {
  for (const patch of [
    { siteSlug: '../admin' }, { siteSlug: 'Mon-Site' }, { name: '' },
    { iosBundleIdentifier: 'invalid' }, { androidPackage: 'com.bad-name.app' },
  ]) assert.throws(() => configTools.validateSiteBuild({ ...valid, ...patch }), JSON.stringify(patch))
})

test('refuse les origines API non HTTPS ou contenant des données supplémentaires', () => {
  for (const apiOrigin of [
    'http://api.example.com', 'https://user:pass@api.example.com',
    'https://api.example.com/api', 'https://api.example.com?token=x',
    'https://api.example.com#fragment', 'not-a-url',
  ]) assert.throws(() => configTools.validateSiteBuild({ ...valid, apiOrigin }), apiOrigin)
})

test('refuse les secrets et les champs inconnus', () => {
  for (const patch of [{ token: 'secret' }, { apiKey: 'secret' }, { easProjectId: 'invalid' }]) {
    assert.throws(() => configTools.validateSiteBuild({ ...valid, ...patch }))
  }
})

test('applique les identifiants natifs et les données publiques à Expo', () => {
  const base = { name: 'Studio', slug: 'studio', ios: { supportsTablet: true }, android: {}, extra: { other: 1 } }
  assert.equal(configTools.configureExpo(base, null), base)
  const easProjectId = '12345678-1234-1234-1234-123456789abc'
  const configured = configTools.configureExpo(base, { ...valid, easProjectId })
  assert.equal(configured.name, valid.name)
  assert.equal(configured.slug, valid.siteSlug)
  assert.equal(configured.ios.bundleIdentifier, valid.iosBundleIdentifier)
  assert.equal(configured.ios.supportsTablet, true)
  assert.equal(configured.android.package, valid.androidPackage)
  assert.deepEqual(configured.extra.siteBuild, { ...valid, easProjectId })
  assert.equal(configured.extra.eas.projectId, easProjectId)
})
