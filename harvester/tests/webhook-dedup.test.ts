import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deduplicateReleaseWebhooks } from '../src/core/webhook-dedup.js'
test('deduplicates webhook release event triples', () => {
  const events = [{ webhookId: 'h', eventType: 'publish', releaseId: 'r' }, { webhookId: 'h', eventType: 'publish', releaseId: 'r' }, { webhookId: 'h', eventType: 'unpublish', releaseId: 'r' }]
  assert.equal(deduplicateReleaseWebhooks(events).length, 2)
})
