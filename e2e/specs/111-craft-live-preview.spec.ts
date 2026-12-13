import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft split-screen preview supports devices, targets, and live drafts', async ({ page }) => {
  const slug = `craft-preview-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Preview E2E' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/entries/new`)
    await page.getByRole('button', { name: /live preview/i }).click()
    const preview = page.getByTestId('live-preview')
    await expect(preview).toBeVisible()
    for (const device of ['Desktop', 'Tablette', 'Mobile']) {
      await page.getByRole('button', { name: device, exact: true }).click()
      await expect(preview).toHaveAttribute('data-device', device.toLowerCase())
    }
    for (const target of ['Page', 'Carte', 'Social']) {
      await page.getByRole('button', { name: target, exact: true }).click()
      await expect(preview).toHaveAttribute('data-target', target.toLowerCase())
    }
    const title = page.getByLabel(/title/i).first()
    await title.fill('Draft preview updated')
    await expect(preview).toContainText('Draft preview updated')
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
