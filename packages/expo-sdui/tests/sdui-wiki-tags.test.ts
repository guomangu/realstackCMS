import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extractHashtags, summarizeRevisionDiff } from '../src/wiki-tags.mjs'

test('hashtags are lowercase, deduplicated, length-limited, and capped', () => {
  const tags = Array.from({ length: 22 }, (_, index) => `#Tag_${index}`).join(' ')
  assert.deepEqual(extractHashtags('#Wiki #wiki #a #' + 'x'.repeat(33) + ' ' + tags).slice(0, 3), ['wiki', 'tag_0', 'tag_1'])
  assert.equal(extractHashtags(tags).length, 20)
})

test('revision summaries safely report changed fields or fallback summary', () => {
  assert.deepEqual(summarizeRevisionDiff({ version: 3, changes: { title: {}, body: {} } }), { version: 3, changedCount: 2, summaryLabel: 'Champs modifiés : title, body' })
  assert.deepEqual(summarizeRevisionDiff({ summary: '<b>Revert</b>' }), { version: null, changedCount: 0, summaryLabel: 'bRevert/b' })
})
