import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'

test('notification workflows, hierarchical knowledge and booking slots', async ({ request, page }) => {
  const slug = `notify-knowledge-booking-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const admin = (path: string, init: RequestInit = {}) => apiFetch(path, { ...init, headers: { authorization: `Bearer ${accessToken}`, ...(init.headers as Record<string, string> ?? {}) } })
  const visitor = async (handle: string) => (await admin(`/api/v1/public/${slug}/auth/register`, { method: 'POST', body: JSON.stringify({ email: `${handle}-${slug}@example.test`, handle, password: 'Visitor-Secret-123', displayName: handle }) })).json() as Promise<{ jwt: string }>
  try {
    expect((await admin('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Notification Knowledge Booking' }) })).status()).toBe(201)
    expect((await admin(`/api/v1/admin/sites/${slug}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
    const alice = await visitor('alice'), author = await visitor('author')
    expect((await admin(`/api/v1/forms/${slug}/publier-post/submissions`, { method: 'POST', headers: { authorization: `Bearer ${author.jwt}` }, body: JSON.stringify({ data: { title: 'Hello @alice', body: 'Welcome @alice' } }) })).ok).toBeTruthy()
    expect((await admin(`/api/v1/public/${slug}/notifications?handle=alice`, { headers: { authorization: `Bearer ${alice.jwt}` } })).status()).toBe(200)
    expect((await admin(`/api/v1/public/${slug}/notifications/read`, { method: 'POST', headers: { authorization: `Bearer ${alice.jwt}` }, body: '{}' })).ok).toBeTruthy()
    const parent = await admin(`/api/v1/admin/sites/${slug}/glossary`, { method: 'POST', body: JSON.stringify({ term: 'Knowledge root', definition: 'Root node', published: true }) })
    expect(parent.ok).toBeTruthy(); const root = await parent.json() as { id: string }
    expect((await admin(`/api/v1/admin/sites/${slug}/glossary`, { method: 'POST', body: JSON.stringify({ term: 'Knowledge child', definition: 'Child node', parentId: root.id, published: true }) })).ok).toBeTruthy()
    const service = await admin(`/api/v1/admin/sites/${slug}/bookings/services`, { method: 'POST', body: JSON.stringify({ slug: 'consultation', title: 'Consultation', durationMinutes: 30, capacity: 1, status: 'published' }) })
    expect(service.ok).toBeTruthy(); const serviceData = await service.json() as { id: string }
    const slotStart = new Date(Date.now() + 86400000); slotStart.setUTCHours(12, 0, 0, 0)
    const slotEnd = new Date(slotStart.getTime() + 30 * 60000)
    const availability = await request.get(`${API}/api/v1/render/${slug}/bookings/availability?serviceId=${serviceData.id}&start=${encodeURIComponent(slotStart.toISOString())}&end=${encodeURIComponent(slotEnd.toISOString())}`)
    expect(availability.ok()).toBeTruthy(); expect((await availability.json()).available).toBe(1)
    const booking = await request.post(`${API}/api/v1/render/${slug}/bookings`, { data: { serviceId: serviceData.id, slotStart: slotStart.toISOString(), slotEnd: slotEnd.toISOString(), customerName: 'E2E guest', customerEmail: 'guest@example.test' } })
    expect([200, 201]).toContain(booking.status())
    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${message.text()} ${message.location().url}`) })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    for (const route of ['knowledge', 'bookings']) { await page.goto(`/studio/${slug}/${route}`); await expect(page.locator('main').first()).toBeVisible() }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally { await admin(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
