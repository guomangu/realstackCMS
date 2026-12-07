import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extractMentions, normalizeNotificationBellNode } from '../src/notifications.mjs'

test('mention extraction deduplicates handles', () => {
  assert.deepEqual(extractMentions('Hi @ada, ask @sam and @ada again; @bob_2'), ['ada', 'sam', 'bob_2'])
  assert.deepEqual(extractMentions('no mentions'), [])
})

test('notification bell nodes normalize component, props, and children', () => {
  assert.deepEqual(normalizeNotificationBellNode({ component: 'ui.notification_bell', resolvedProps: { handle: 'ada' } }), {
    type: 'NotificationBell', props: { handle: 'ada' }, children: [],
  })
  assert.equal(normalizeNotificationBellNode({ component: 'ui.content_card' }), null)
})
