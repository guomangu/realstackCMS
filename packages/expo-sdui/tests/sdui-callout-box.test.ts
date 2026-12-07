import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCalloutBoxNode } from '../src/callout-box.mjs'

describe('normalizeCalloutBoxNode', () => {
  it('normalizes supported callout variants and text', () => {
    assert.deepEqual(normalizeCalloutBoxNode({ component: 'ui.callout_box', props: { variant: 'warning', title: ' Careful ', text: ' Details ' } }), { type: 'ui.callout_box', variant: 'warning', title: 'Careful', text: 'Details' })
  })
  it('falls back to info and ignores unrelated widgets', () => {
    assert.equal(normalizeCalloutBoxNode({ type: 'ui.callout_box', props: { variant: 'script' } }).variant, 'info')
    assert.equal(normalizeCalloutBoxNode({ type: 'ui.heading_text' }), null)
  })
})
