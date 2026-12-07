import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio, normalizeSiteSummary } from '../src/summary.mjs'

describe('site summary helpers', () => {
  it('calculates WCAG contrast ratios for hex colors', () => {
    assert.equal(contrastRatio('#000', '#fff'), 21)
    assert.equal(contrastRatio('invalid', '#fff'), 1)
  })
  it('normalizes summary fields, theme colors and safe counts', () => {
    assert.deepEqual(normalizeSiteSummary({ site: { slug: 'demo', name: ' Demo ' }, theme: { mode: 'dark', background: '#000000', text: '#ffffff', accent: 'url(javascript:bad)' }, stats: { posts: 4.8, bad: 'no' }, topTags: [{ tag: ' news ', count: -1 }, { tag: '' }], topContributors: [{ handle: 'ada', totalLikes: 3 }] }), {
      site: { slug: 'demo', name: 'Demo' }, theme: { mode: 'dark', background: '#000000', text: '#ffffff' }, contrastRatio: 21,
      stats: { posts: 4 }, topTags: [{ tag: 'news', count: 0 }], topContributors: [{ handle: 'ada', displayName: '', totalLikes: 3 }],
    })
  })
})
