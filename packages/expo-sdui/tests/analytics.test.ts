import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildAnalyticsCollectPayload, normalizePopularPagesNode } from '../src/analytics.mjs'
describe('analytics helpers', () => {
  it('normalizes popular pages', () => assert.equal(normalizePopularPagesNode({props:{limit:3}}).props.limit, 3))
  it('builds collection payload', () => assert.deepEqual(buildAnalyticsCollectPayload('/a',{event:'click'}), {path:'/a',event:'click'}))
})
