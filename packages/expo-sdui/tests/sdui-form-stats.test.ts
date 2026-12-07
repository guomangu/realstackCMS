import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizePublicFormStatsNode } from '../src/form-stats.mjs'

describe('normalizePublicFormStatsNode', () => {
  it('normalizes props and safe non-negative stat counts', () => {
    assert.deepEqual(normalizePublicFormStatsNode({ component: 'ui.form_stats', props: { uid: 'contact', title: ' Stats ' } }, { submissions: '4.8', pending: -1, invalid: 'no' }), {
      type: 'ui.form_stats', uid: 'contact', title: 'Stats', stats: { submissions: 4, pending: 0 },
    })
  })
  it('ignores nodes for other widgets', () => assert.equal(normalizePublicFormStatsNode({ type: 'ui.form_embed' }), null))
})
