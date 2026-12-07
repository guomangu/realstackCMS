import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Booking services support availability, reservations, conflicts, and cancellation', async ({ request, page }) => {
  const slug = `booking-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Booking E2E' }) })).status()).toBe(201)
    const serviceResponse = await apiFetch(`/api/v1/admin/sites/${slug}/booking/services`, { method: 'POST', body: JSON.stringify({
      name: 'Consultation', durationMinutes: 30, isPublished: true,
    }) })
    expect(serviceResponse.ok).toBeTruthy(); const service = await serviceResponse.json()
    const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
    const availability = await request.get(`${API}/api/v1/render/${slug}/booking/availability?serviceId=${service.id}&date=${date}`)
    expect(availability.status()).toBe(200); const slots = await availability.json()
    const slot = Array.isArray(slots) ? slots[0] : slots.slots[0]
    expect(slot).toBeTruthy()
    const payload = { serviceId: service.id, date, startTime: slot.startTime ?? slot.start, name: 'E2E Guest', email: 'booking@example.test' }
    const created = await request.post(`${API}/api/v1/render/${slug}/booking/bookings`, { data: payload })
    expect([200, 201]).toContain(created.status()); const booking = await created.json()
    const conflict = await request.post(`${API}/api/v1/render/${slug}/booking/bookings`, { data: payload })
    expect(conflict.status()).toBe(409)
    const canceled = await request.get(`${API}/api/v1/render/${slug}/booking/cancel?token=${encodeURIComponent(booking.cancellationToken)}`)
    expect(canceled.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/bookings`); await expect(page.getByText(/booking|service/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
