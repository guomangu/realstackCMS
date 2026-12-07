import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { extractMentions, createMemoryNotificationStore } from '../src/cms/events/notification-store.js'
import { createCmsNotificationsRouter } from '../src/routes/cms-notifications.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import { isCommunityEvent } from '../src/routes/cms-realtime-feeds.js'
import { signEndUserJwt } from '../src/cms/auth/end-user-jwt.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { submitForm } from '../src/cms/plugins/builtin/forms/forms-service.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'
import { assertSubmitAccess } from '../src/cms/plugins/builtin/forms/forms-moderation.js'

test('extracts bounded, unique case-insensitive nested mentions', () => {
  assert.deepEqual(extractMentions({ body: 'Hi @Alice and @ALICE', nested: ['@bob', 'x@y.com', `@${'a'.repeat(33)}`] }), ['alice', 'bob'])
  assert.equal(extractMentions({ text: Array(500).fill('@userxx') }).length, 1)
})

test('form submissions index mentions and publish privacy-safe notification events', async () => {
  const store = createMemoryFormStore(), events = createEventBus(), notifications = createMemoryNotificationStore(), form = await store.upsertForm({ siteId: 's', uid: 'contact', name: 'Contact', fields: [{ name: 'body', label: 'Body', type: 'text' }] })
  const received: string[] = []; events.on('notification.created', (event) => { received.push(event.type); assert.equal(JSON.stringify(event).includes('alice'), false) })
  await submitForm({ store, events, notifications }, { siteId: 's', formUid: form.uid, data: { body: 'Hello @Alice' } })
  assert.equal((await notifications.listForRecipient('s', 'alice')).length, 1)
  assert.equal(isCommunityEvent('s', { type: 'notification.created', siteId: 's', occurredAt: '' }), true)
  assert.deepEqual(received, ['notification.created'])
})

test('notification routes resolve query or JWT handles and mark one/all read', async () => {
  const store = createMemoryNotificationStore(), events = createEventBus(), secret = 'secret', users = { listUsers: async () => [{ id: 'u', username: 'alice', email: 'a@example.com' }] }
  await store.createMany([{ siteId: 's', recipientHandle: 'alice', actorHandle: null, kind: 'mention', entityUid: 'post', documentId: 'd', excerpt: 'Hi' }])
  const app = new Hono().route('/', createCmsNotificationsRouter({ sites: { findBySlug: async () => ({ id: 's', slug: 'site' }) } as never, store, endUsers: users as never, endUserSecret: secret, events }))
  app.onError((e, c) => c.json({}, (e as { status?: 400 }).status ?? 500))
  const token = signEndUserJwt({ sub: 'u', siteId: 's', exp: Date.now() + 10000 }, secret)
  assert.equal((await app.request('/api/v1/public/site/notifications')).status, 400)
  assert.equal(((await (await app.request('/api/v1/public/site/notifications?handle=alice')).json()) as { unreadCount: number }).unreadCount, 1)
  const jwt = await app.request('/api/v1/public/site/notifications', { headers: { authorization: `Bearer ${token}` } }); assert.equal((await jwt.json() as { items: unknown[] }).items.length, 1)
  const itemId = (await store.listForRecipient('s', 'alice'))[0].id
  assert.deepEqual(await (await app.request('/api/v1/public/site/notifications/read?handle=alice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: itemId }) })).json(), { updated: 1 })
  assert.equal((await store.listForRecipient('s', 'alice', { unreadOnly: true })).length, 0)
})

test('role-restricted form submissions reject unauthorized callers and accept allowed roles', async () => {
  const store = createMemoryFormStore(), site = { id: 's', slug: 'site' }, form = await store.upsertForm({ siteId: 's', uid: 'restricted', name: 'Restricted', fields: [], accessPolicy: { submitRole: 'roles', allowedRoles: ['editor'] } })
  assert.throws(() => assertSubmitAccess(form, { type: 'user', id: 'u', scopes: ['viewer'] }, 'viewer'), { status: 403 })
  let role = 'viewer'; const app = new Hono().route('/', createFormsRouter({ store, sites: { findBySlug: async () => site } as never, authorizer: { authorize: async () => ({ type: 'user', id: 'u', scopes: [role] }) } as never }))
  app.onError((e, c) => c.json({}, (e as { status?: 403 }).status ?? 500))
  const send = () => app.request('/api/v1/forms/site/restricted/submissions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer invalid' }, body: JSON.stringify({ data: {} }) })
  assert.equal((await send()).status, 403); role = 'editor'; assert.equal((await send()).status, 201)
})
