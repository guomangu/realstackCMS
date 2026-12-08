import { afterEach, describe, expect, it, vi } from 'vitest'
import { cmsNotifications } from '../src/cms/api/cms-notifications-client'
import { listAdminKnowledge, upsertAdminKnowledge } from '../src/cms/api/cms-knowledge-client'
import { getBookingAvailability, createPublicBooking } from '../src/cms/api/cms-bookings-client'

afterEach(() => vi.unstubAllGlobals())
const ok = (payload: unknown) => Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }))

describe('notifications, knowledge tree and booking slots', () => {
  it('loads unread notifications and marks them read', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ items: [{ id: 'n1', readAt: null }], unreadCount: 1 }))
    vi.stubGlobal('fetch', fetchMock)
    await cmsNotifications.list('demo', { handle: 'ada', token: 'jwt' })
    await cmsNotifications.markRead('demo', { handle: 'ada', token: 'jwt' })
    expect(fetchMock.mock.calls[0][0]).toContain('/notifications')
    expect(fetchMock.mock.calls[1][1].method).toBe('POST')
  })

  it('persists hierarchical knowledge and retrieves booking availability/slot', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ items: [{ id: 'node-1', children: [{ id: 'node-2' }] }], slots: [{ startTime: '10:00' }], id: 'booking-1' }))
    vi.stubGlobal('fetch', fetchMock)
    const term = { term: 'Guide / Branch', definition: 'A nested guide' }
    await upsertAdminKnowledge('demo', term)
    await listAdminKnowledge('demo')
    await getBookingAvailability('demo', 'service-1', '2026-06-10')
    await createPublicBooking('demo', { serviceId: 'service-1', slotStart: '2026-06-10T10:00:00.000Z', slotEnd: '2026-06-10T10:30:00.000Z', customerName: 'Ada', customerEmail: 'ada@example.test' })
    expect(fetchMock.mock.calls[0][0]).toContain('/glossary')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(term)
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/booking-slots'))).toBe(true)
    expect(fetchMock.mock.calls[3][0]).toMatch(/\/render\/demo\/bookings$/)
  })
})
