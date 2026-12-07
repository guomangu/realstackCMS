import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCommentTree } from '../src/comments-tree.mjs'
import { normalizeCommunityStats, normalizeTrendingFeed, normalizeContributorsGrid, normalizeTagCloud, normalizeDocNeighbors, normalizeActivityFeed } from '../src/community-stats.mjs'

describe('normalizeCommunityStats', () => {
  it('returns the stable community stats shape with non-negative integers', () => {
    assert.deepEqual(normalizeCommunityStats({ siteSlug: 'demo', publishedPosts: 2.9, publishedWikiPages: -1, publishedComments: '4', totalLikes: 'bad', contributorsCount: 1e30 }), {
      siteSlug: 'demo', publishedPosts: 2, publishedWikiPages: 0, publishedComments: 4, totalLikes: 0, contributorsCount: Number.MAX_SAFE_INTEGER,
    })
  })
  it('uses defaults for absent or invalid payloads', () => {
    assert.deepEqual(normalizeCommunityStats(null), { siteSlug: '', publishedPosts: 0, publishedWikiPages: 0, publishedComments: 0, totalLikes: 0, contributorsCount: 0 })
  })
  it('normalizes trending entries and removes unsafe URLs', () => {
    assert.deepEqual(normalizeTrendingFeed({ siteSlug: 'demo', items: [{ title: 'Safe', url: 'https://example.test', likes: '2.7', pinned: 1 }, { title: 'Unsafe', url: 'javascript:alert(1)', likes: -4, pinned: true }] }), {
      siteSlug: 'demo', items: [{ title: 'Safe', url: 'https://example.test', likes: 2, pinned: false }, { title: 'Unsafe', likes: 0, pinned: true }],
    })
  })
  it('normalizes contributor names and safe integer counts', () => {
    assert.deepEqual(normalizeContributorsGrid({ siteSlug: 'demo', items: [{ handle: 'ada', displayName: 'Ada', postCount: '2.8', wikiCount: -1, totalLikes: 1e30 }] }), {
      siteSlug: 'demo', items: [{ handle: 'ada', displayName: 'Ada', postCount: 2, wikiCount: 0, totalLikes: Number.MAX_SAFE_INTEGER }],
    })
  })
  it('trims tag labels, removes hashes, and drops empty entries', () => {
    assert.deepEqual(normalizeTagCloud({ siteSlug: 'demo', items: [{ tag: ' ##news ', count: '3.9' }, { tag: '###', count: 2 }, { tag: ' tech ', count: -1 }] }), {
      siteSlug: 'demo', items: [{ tag: 'news', count: 3 }, { tag: 'tech', count: 0 }],
    })
  })
  it('normalizes neighbors and rejects unsafe URLs', () => {
    assert.deepEqual(normalizeDocNeighbors({ siteSlug: 'demo', entityUid: 'wiki', slug: 'start', prev: { title: 'Previous', url: '/wiki/prev' }, next: { title: 'Unsafe', url: 'javascript:alert(1)' } }), {
      siteSlug: 'demo', entityUid: 'wiki', slug: 'start', prev: { title: 'Previous', url: '/wiki/prev' }, next: null,
    })
  })
  it('filters unsupported activity kinds and unsafe URLs', () => {
    assert.deepEqual(normalizeActivityFeed({ siteSlug: 'demo', items: [{ kind: 'wiki', likes: '2', url: '/wiki/one' }, { kind: 'post', likes: -1, url: 'javascript:bad' }, { kind: 'other' }] }), {
      siteSlug: 'demo', items: [{ kind: 'wiki', likes: 2, url: '/wiki/one' }, { kind: 'post', likes: 0 }],
    })
  })
  it('sanitizes threaded comments and bounds reply depth', () => {
    const tree = normalizeCommentTree({ siteSlug: 'demo', items: [{ id: '1', text: '<hi>', likes: -2, replies: [{ id: '2', content: 'reply', replies: [{ id: '3' }] }] }] }, 1)
    assert.deepEqual(tree, { siteSlug: 'demo', items: [{ id: '1', author: '', text: 'hi', createdAt: '', likes: 0, replies: [{ id: '2', author: '', text: 'reply', createdAt: '', likes: 0, replies: [] }] }] })
  })
})
