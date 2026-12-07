import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizePublicManifest } from '../src/manifest.mjs'

describe('normalizePublicManifest', () => {
  it('normalizes the public manifest collections and copies objects', () => {
    const input = { site: { slug: 'demo' }, theme: { mode: 'dark' }, navigation: [{ label: 'Home' }, null], pages: [{ slug: 'home' }], entities: [] }
    assert.deepEqual(normalizePublicManifest(input), { site: { slug: 'demo' }, theme: { mode: 'dark' }, navigation: [{ label: 'Home' }], pages: [{ slug: 'home' }], entities: [] })
  })
  it('returns null for invalid payloads', () => {
    assert.equal(normalizePublicManifest(null), null)
    assert.deepEqual(normalizePublicManifest({ navigation: 'invalid' }), { site: {}, theme: {}, navigation: [], pages: [], entities: [] })
  })
})
