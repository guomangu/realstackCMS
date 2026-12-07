import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeReadingStatsNode } from '../src/reading-stats.mjs'

describe('normalizeReadingStatsNode', () => {
  it('normalizes props and clamps reading counters', () => {
    assert.deepEqual(normalizeReadingStatsNode({ component: 'ui.reading_stats', props: { entityUid: 'article', slug: 'intro', title: ' Read ' } }, { wordCount: '120', readingMinutes: 2.8, views: -1 }), {
      type: 'ui.reading_stats', entityUid: 'article', slug: 'intro', title: 'Read', wordCount: 120, readingMinutes: 2, views: 0,
    })
  })
  it('ignores nodes for other widgets', () => assert.equal(normalizeReadingStatsNode({ type: 'ui.heading_text' }), null))
})
