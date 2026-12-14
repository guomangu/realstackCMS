import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { InMemoryTicketStore } from '../src/cms/tickets/ticket-store.js'
import type { Ticket } from '../src/cms/tickets/ticket-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createScopedTokenAuth } from './cms-tenant-scope.support.js'
import { createTicketsRouter } from '../src/routes/cms-tickets-routes.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

test('ticket admin reply is scoped to parent site and preserves foreign ticket', async () => {
  const sites = createMemoryStores().sites, store = new InMemoryTicketStore(), scoped = createScopedTokenAuth(['sites:read', 'sites:write'])
  const siteA = await sites.create({ slug: 'ticket-a', name: 'A' }), siteB = await sites.create({ slug: 'ticket-b', name: 'B' })
  scoped.setSites(sites); scoped.allowedSiteIds.push(siteA.id)
  const app = new Hono(); registerErrorHandlers(app); app.route('/', createTicketsRouter({ store, sites, authorizer: scoped.authorizer }))
  const ticket = (siteId: string, subject: string): Ticket => ({ id: randomUUID(), siteId, ticketNumber: randomUUID(), customerEmail: 'customer@example.test', subject, priority: 'normal', status: 'open', accessToken: randomUUID() })
  const own = await store.createTicket(ticket(siteA.id, 'A request')), foreign = await store.createTicket(ticket(siteB.id, 'B request'))
  const headers = { authorization: `Bearer ${scoped.token}`, 'content-type': 'application/json' }, before = store.messages.length
  const cross = await app.request(`/api/v1/admin/sites/ticket-a/tickets/${foreign.id}/reply`, { method: 'POST', headers, body: JSON.stringify({ body: 'wrong tenant' }) })
  const unknown = await app.request(`/api/v1/admin/sites/ticket-a/tickets/${randomUUID()}/reply`, { method: 'POST', headers, body: JSON.stringify({ body: 'unknown ticket' }) })
  assert.equal(cross.status, 404); assert.equal((await cross.json() as { error: { code: string } }).error.code, 'TICKET_NOT_FOUND')
  assert.equal(unknown.status, 404); assert.equal((await unknown.json() as { error: { code: string } }).error.code, 'TICKET_NOT_FOUND')
  assert.equal(store.messages.length, before); assert.equal((await store.listTickets(siteB.id))[0]?.status, 'open')
  await assert.rejects(store.addMessage({ id: randomUUID(), siteId: siteA.id, ticketId: foreign.id, senderType: 'agent', body: 'wrong tenant' }), /TICKET_NOT_FOUND/)
  assert.equal(store.messages.length, before)
  const reply = await app.request(`/api/v1/admin/sites/ticket-a/tickets/${own.id}/reply`, { method: 'POST', headers, body: JSON.stringify({ body: 'A reply' }) })
  assert.equal(reply.status, 201); assert.equal(store.messages.length, before + 1)
  assert.deepEqual(store.messages.at(-1), { id: (await reply.json() as { id: string }).id, siteId: siteA.id, ticketId: own.id, senderType: 'agent', body: 'A reply', createdAt: store.messages.at(-1)?.createdAt })
})
