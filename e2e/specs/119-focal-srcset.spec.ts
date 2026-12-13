import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test, expect } from '@playwright/test'
import { API, TOKEN, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Focal image transforms provide responsive srcset output', async ({ request, page }) => {
  const slug = `focal-srcset-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', {
      method: 'POST',
      body: JSON.stringify({ slug, name: 'Focal Srcset E2E' }),
    })).status()).toBe(201)
    const image = readFileSync(resolve(process.cwd(), 'e2e/assets/p12-neutral-photo.png'))
    const upload = await request.post(`${API}/api/v1/cms/${slug}/media`, {
      headers: { authorization: `Bearer ${TOKEN}` },
      multipart: { alt: 'E2E image', file: { name: 'photo.png', mimeType: 'image/png', buffer: image } },
    })
    expect(upload.status()).toBe(201)
    const media = await upload.json()
    const binary = await request.get(`${API}/api/v1/cms/${slug}/media/${media.id}/transform?w=400&h=200&fit=cover`, {
      headers: { authorization: `Bearer ${TOKEN}` },
    })
    expect(binary.status()).toBe(200)
    expect(binary.headers()['content-type']).toMatch(/^image\/webp(?:;|$)/)
    expect((await binary.body()).length).toBeGreaterThan(0)
    const metadata = await request.get(`${API}/api/v1/render/${slug}/media/${media.id}/transform?w=400&h=200&fit=cover`)
    expect(metadata.status()).toBe(200)
    expect(metadata.headers()['content-type']).toMatch(/application\/json/)
    const data = await metadata.json()
    expect(data.id).toBe(media.id)
    expect(data.url).toContain(`${media.url}?w=400&h=200&fit=cover`)
    expect(data.srcset).toContain('w=1200&h=600')
    expect(data.focalPoint).toEqual({ x: 0.5, y: 0.5 })
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
    await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    await page.goto(`/studio/${slug}/media`)
    await expect(page.getByText(/Media|Médias/i).first()).toBeVisible()
    expect(errors).toEqual([])
    expect(consoleErrors).toEqual([])
  } finally {
    await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
  }
})
