import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerErrorHandlers } from '../src/lib/errors.js'
import { createAutomationsAdminRouter } from '../src/routes/cms-automations-admin.js'
import { createBookingsAdminRouter } from '../src/routes/cms-bookings-admin.js'
import { createKnowledgeRouter } from '../src/routes/cms-knowledge-routes.js'

const sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) } as never
const req = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

test('notification workflows support list, create and trigger', async () => {
  const rules: unknown[] = [], store = { listRules: async () => rules, upsertRule: async (value: unknown) => (rules.push(value), value), triggerEvent: async (_id: string, event: string) => [{ event }] }
  const app = new Hono(); app.route('/', createAutomationsAdminRouter({ sites, automations: store as never })); registerErrorHandlers(app)
  assert.deepEqual(await (await app.request('/api/v1/admin/sites/sitegu/notification-workflows')).json(), { items: [] })
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/notification-workflows', req({ name: 'Notify', triggerEvent: 'booking.created', actionType: 'email', actionConfig: {} }))).status, 201)
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/notification-workflows/trigger', req({ event: 'booking.created' }))).status, 200)
})

test('booking slots list and creation reject overlapping appointments', async () => {
  const bookings: { start: Date; end: Date }[] = [], store = {
    getAvailability: async (_site: string, _service: string, start: Date, end: Date) => bookings.every((b) => end <= b.start || start >= b.end),
    createBooking: async (booking: { slotStart: Date; slotEnd: Date }) => (bookings.push({ start: booking.slotStart, end: booking.slotEnd }), booking),
    listServices: async () => [], listBookings: async () => [], listSlots: async () => [], updateStatus: async () => null,
  }
  const app = new Hono(); app.route('/', createBookingsAdminRouter({ sites, bookings: store as never })); registerErrorHandlers(app)
  const base = '/api/v1/admin/sites/sitegu/bookings', slot = { serviceId: 'svc', slotStart: '2026-01-01T10:00:00.000Z', slotEnd: '2026-01-01T11:00:00.000Z', customerName: 'Ada', customerEmail: 'ada@example.com' }
  assert.equal((await app.request(`${base}/slots?serviceId=svc&start=2026-01-01T10%3A00%3A00.000Z&end=2026-01-01T11%3A00%3A00.000Z`)).status, 200)
  assert.equal((await app.request(base, req(slot))).status, 201)
  assert.equal((await app.request(base, req(slot))).status, 409)
})

test('knowledge tree returns grouped knowledge nodes', async () => {
  const store = { listGlossary: async () => [{ id: 'term', term: 'CMS', category: 'Basics' }], listFaqs: async () => [], markFaqHelpful: async () => null }
  const app = new Hono(); app.route('/', createKnowledgeRouter({ sites, store: store as never })); registerErrorHandlers(app)
  assert.deepEqual(await (await app.request('/api/v1/admin/sites/sitegu/knowledge/tree')).json(), { items: [{ category: 'Basics', items: [{ id: 'term', term: 'CMS', category: 'Basics' }] }] })
})
