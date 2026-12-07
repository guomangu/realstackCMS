import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseSiteEventEnvelope, resolveEndUserCapabilities } from '../src/site-events-rbac.mjs'

test('SSE envelopes parse, normalize fields, and reject malformed events', () => {
  assert.deepEqual(parseSiteEventEnvelope(JSON.stringify({ type: 'form.moderated', data: { formUid: 'contact', moderationStatus: 'published', occurredAt: '2025-01-01T00:00:00Z' } })), {
    type: 'form.moderated', entityUid: null, documentId: null, formUid: 'contact', moderationStatus: 'published', occurredAt: '2025-01-01T00:00:00Z',
  })
  assert.equal(parseSiteEventEnvelope('{invalid'), null)
  assert.equal(parseSiteEventEnvelope({ data: {} }), null)
  assert.equal(parseSiteEventEnvelope({ type: 'x', occurredAt: 'not-a-date' }), null)
  assert.equal(parseSiteEventEnvelope({ type: 'x', entityUid: 2 }), null)
})

test('role capabilities are deterministic and least-privilege for unknown roles', () => {
  assert.equal(resolveEndUserCapabilities('public').canRead, true)
  assert.equal(resolveEndUserCapabilities('contributor').canEditWiki, true)
  assert.equal(resolveEndUserCapabilities('moderator').canModerate, true)
  assert.equal(resolveEndUserCapabilities('unknown').canRead, false)
  assert.notEqual(resolveEndUserCapabilities('editor'), resolveEndUserCapabilities('editor'))
})
