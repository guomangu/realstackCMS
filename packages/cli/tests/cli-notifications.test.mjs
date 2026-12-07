import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApiClient } from '../src/http.mjs'
import { notificationsListCommand, notificationsReadCommand } from '../src/commands/notifications.mjs'

test('notification list and read commands call stub HTTP endpoints', async () => {
  const calls = []
  const client = createApiClient({ baseUrl: 'https://stub.local', fetchImpl: async (url, init) => {
    calls.push({ url: new URL(url).pathname + new URL(url).search, method: init.method, body: JSON.parse(init.body || '{}') })
    return new Response(JSON.stringify({ ok: true }), { status: 200 })
  } })
  await notificationsListCommand({ client, siteSlug: 'demo site', handle: 'ada', unread: true })
  await notificationsReadCommand({ client, siteSlug: 'demo', handle: 'ada', id: 'notice/1' })
  assert.deepEqual(calls, [
    { url: '/api/v1/admin/sites/demo%20site/notifications?handle=ada&unread=true', method: 'GET', body: {} },
    { url: '/api/v1/admin/sites/demo/notifications/read', method: 'POST', body: { handle: 'ada', id: 'notice/1' } },
  ])
})
