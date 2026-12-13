import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft index, drafts, relations, and asset controls work together', async ({ page }) => {
  const slug = `craft-index-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Index E2E' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/entries`)
    await page.getByRole('button', { name: /columns/i }).click()
    await page.getByLabel(/status/i).check(); await page.getByRole('button', { name: /save view/i }).click()
    await expect(page.getByText(/saved view/i)).toBeVisible()
    await page.getByRole('button', { name: /new entry/i }).click()
    await expect(page.getByTestId('craft-status-pill')).toBeVisible()
    await page.getByRole('button', { name: /save draft/i }).click()
    await page.getByRole('button', { name: /named drafts/i }).click()
    await page.getByRole('button', { name: /auto-save/i }).click()
    await page.getByRole('button', { name: /revisions/i }).click(); await page.getByRole('button', { name: /restore/i }).first().click()
    await page.getByRole('button', { name: /create related/i }).click(); await expect(page.getByTestId('relation-create-form')).toBeVisible()
    await page.goto(`/studio/${slug}/assets`)
    await page.getByRole('button', { name: /focal point/i }).click(); await expect(page.getByTestId('asset-focal-point')).toBeVisible()
    await page.getByRole('button', { name: /replace asset/i }).click(); await expect(page.getByTestId('asset-replace-dialog')).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
