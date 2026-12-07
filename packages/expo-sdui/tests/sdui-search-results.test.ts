import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizePublicTypes, normalizeSearchResults } from '../src/search-results.mjs'

describe('search result normalizers', () => {
  it('normalizes result rows and ignores unsafe URLs', () => {
    assert.deepEqual(normalizeSearchResults({ total: '2', items: [{ id: 1, title: ' Guide ', entityUid: 'wiki', url: '/wiki/guide' }, { title: 'Bad', url: 'javascript:bad' }] }), {
      items: [{ id: '1', title: 'Guide', excerpt: '', entityUid: 'wiki', url: '/wiki/guide' }, { id: '', title: 'Bad', excerpt: '', entityUid: '', url: '' }], total: 2,
    })
  })
  it('normalizes public entity types from backend items contract', () => assert.deepEqual(normalizePublicTypes({ siteSlug: 'demo', items: [{ uid: 'wiki', displayName: 'Wiki' }, { name: 'missing' }] }), [{ uid: 'wiki', name: 'Wiki' }]))
})
