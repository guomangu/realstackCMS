import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Invoices render as HTML, can be paid, and have a public view', async ({ request, page }) => {
  const slug = `invoices-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Invoices E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/invoices`, { method: 'POST', body: JSON.stringify({ customerName: 'E2E Customer', customerEmail: 'customer@example.test', items: [{ description: 'Service', quantity: 1, unitPriceCents: 5000 }], totalCents: 5000 }) })
    expect(created.ok).toBeTruthy(); const invoice = await created.json()
    const html = await request.get(`${API}/api/v1/admin/sites/${slug}/invoices/${invoice.id}/html`)
    expect(html.ok).toBeTruthy(); expect(await html.text()).toMatch(/html|Invoice/i)
    const paid = await apiFetch(`/api/v1/admin/sites/${slug}/invoices/${invoice.id}/mark-paid`, { method: 'POST', body: '{}' })
    expect(paid.ok).toBeTruthy()
    const publicView = await request.get(`${API}/api/v1/render/${slug}/invoices/${invoice.publicToken}`)
    expect(publicView.ok).toBeTruthy(); expect(JSON.stringify(await publicView.json())).toContain(invoice.number)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/invoices`); await expect(page.getByText(/invoice|billing/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
