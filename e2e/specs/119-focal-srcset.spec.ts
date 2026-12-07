import { test, expect } from '@playwright/test'
import { API, TOKEN, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Focal image transforms provide responsive srcset output', async ({ request, page }) => {
  const slug = `focal-srcset-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Focal Srcset E2E' }) })).status()).toBe(201)
    const upload = await request.post(`${API}/api/v1/cms/${slug}/media`, { headers: { authorization: `Bearer ${TOKEN}` }, multipart: { alt: 'E2E image', file: { name: 'pixel.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf5sAAAAASUVORK5CYII=', 'base64') } } })
    expect(upload.status()).toBe(201); const media = await upload.json()
    const transform = await request.get(`${API}/api/v1/cms/${slug}/media/${media.id}/transform?w=400&h=200&fit=cover`, { headers: { authorization: `Bearer ${TOKEN}` } })
    expect(transform.status()).toBe(200); const data = await transform.json()
    expect(data.srcset).toContain('w=1200&h=600'); expect(data.focalPoint).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/media`); await expect(page.getByText(/Media|Médias/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
