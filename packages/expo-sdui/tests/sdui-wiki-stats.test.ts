import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { extractWikiLinks, normalizeFormStats } from '../src/wiki-stats.mjs'

describe('wiki and form stats helpers', () => {
  it('extracts unique wiki links in source order', () => {
    assert.deepEqual(extractWikiLinks('See [[Home]] and [[ Guide ]] then [[Home]].'), ['Home', 'Guide'])
  })
  it('normalizes and clamps form statistics', () => {
    assert.deepEqual(normalizeFormStats({ stats: { total: 4.8, invalid: 'no', negative: -1, huge: 1e20 } }), { total: 4, invalid: 0, negative: 0, huge: 1_000_000_000 })
    assert.deepEqual(normalizeFormStats({ totalSubmissions: 2, byModerationStatus: { published: 1 }, numericFields: { score: { count: 2, sum: -3, avg: -1.5, min: -2, max: -1 } } }), { totalSubmissions: 2, byModerationStatus: { published: 1 }, numericFields: { score: { count: 2, sum: -3, avg: -1.5, min: -2, max: -1 } } })
    assert.deepEqual(normalizeFormStats(null), {})
  })
})
