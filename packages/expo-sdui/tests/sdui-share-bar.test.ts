import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeShareBarNode } from '../src/share-bar.mjs'

describe('normalizeShareBarNode', () => {
  it('normalizes safe share bar properties', () => {
    assert.deepEqual(normalizeShareBarNode({ component: 'ui.share_bar', props: { path: '/wiki/start', title: 'Share' } }, 'demo'), { type: 'ui.share_bar', siteSlug: 'demo', path: '/wiki/start', title: 'Share', label: '' })
  })
  it('rejects invalid nodes and unsafe paths', () => {
    assert.equal(normalizeShareBarNode({ type: 'ui.content_card' }), null)
    assert.equal(normalizeShareBarNode({ type: 'ui.share_bar', props: { path: 'javascript:bad' } }).path, '/')
  })
})
