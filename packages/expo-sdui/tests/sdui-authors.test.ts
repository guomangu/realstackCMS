import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeAuthorProfile } from '../src/authors.mjs'

describe('normalizeAuthorProfile', () => {
  it('clamps counts and removes unsafe URLs', () => {
    assert.deepEqual(normalizeAuthorProfile({ handle: 'ada', postCount: -2, followers: 2.8, avatarUrl: 'javascript:alert(1)', websiteUrl: 'https://example.test/a' }), {
      handle: 'ada', postCount: 0, followers: 2, avatarUrl: null, websiteUrl: 'https://example.test/a',
    })
  })
  it('supports wrapped profiles and rejects invalid values', () => {
    assert.deepEqual(normalizeAuthorProfile({ author: { articleCount: 1e20 } }), { articleCount: 1_000_000_000 })
    assert.equal(normalizeAuthorProfile(null), null)
  })
})
