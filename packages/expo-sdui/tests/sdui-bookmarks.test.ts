import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeBookmarkList, normalizeBookmarkButtonNode } from '../src/bookmarks.mjs'

describe('normalizeBookmarkList', () => {
  it('normalizes bookmark fields and deduplicates entries', () => {
    const first = { id: '1', entityUid: 'article', documentId: 'a', slug: 'hello', title: 'Hello', createdAt: 'now', extra: true }
    assert.deepEqual(normalizeBookmarkList({ bookmarks: [first, first] }), [{ id: '1', entityUid: 'article', documentId: 'a', slug: 'hello', title: 'Hello', createdAt: 'now' }])
  })
  it('returns an empty list for invalid payloads', () => {
    assert.deepEqual(normalizeBookmarkList(null), [])
    assert.deepEqual(normalizeBookmarkList({ bookmarks: 'bad' }), [])
  })
  it('normalizes bookmark button nodes into safe string props', () => {
    assert.deepEqual(normalizeBookmarkButtonNode({ component: 'ui.bookmark_button', props: { entityUid: 'article', docId: '1', slug: 'hello', docTitle: ' Hello ', label: '' } }), {
      type: 'ui.bookmark_button', entityUid: 'article', docId: '1', slug: 'hello', docTitle: 'Hello', label: 'Favori',
    })
    assert.equal(normalizeBookmarkButtonNode({ type: 'ui.content_card' }), null)
  })
})
