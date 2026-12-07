import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCommunityStats } from '../src/community-stats.mjs'

describe('normalizeCommunityStats', () => {
  it('returns the stable community stats shape with non-negative integers', () => {
    assert.deepEqual(normalizeCommunityStats({ siteSlug: 'demo', publishedPosts: 2.9, publishedWikiPages: -1, publishedComments: '4', totalLikes: 'bad', contributorsCount: 1e30 }), {
      siteSlug: 'demo', publishedPosts: 2, publishedWikiPages: 0, publishedComments: 4, totalLikes: 0, contributorsCount: Number.MAX_SAFE_INTEGER,
    })
  })
  it('uses defaults for absent or invalid payloads', () => {
    assert.deepEqual(normalizeCommunityStats(null), { siteSlug: '', publishedPosts: 0, publishedWikiPages: 0, publishedComments: 0, totalLikes: 0, contributorsCount: 0 })
  })
})
