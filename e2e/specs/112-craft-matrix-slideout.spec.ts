import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft Matrix blocks support editing actions and nested slide-out editing', async ({ page }) => {
  const slug = `craft-matrix-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Matrix E2E' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/fields`)
    await page.getByRole('button', { name: /add matrix block/i }).click()
    const blocks = page.getByTestId('matrix-block')
    await expect(blocks).toHaveCount(1)
    await page.getByRole('button', { name: /add matrix block/i }).click(); await expect(blocks).toHaveCount(2)
    await blocks.last().getByRole('button', { name: /move up|reorder/i }).click()
    await blocks.first().getByRole('button', { name: /collapse/i }).click()
    await blocks.first().getByRole('button', { name: /duplicate/i }).click(); await expect(blocks).toHaveCount(3)
    await blocks.first().getByRole('button', { name: /disable/i }).click()
    await blocks.last().getByRole('button', { name: /edit nested|edit/i }).click()
    await expect(page.getByTestId('slide-out-drawer')).toBeVisible()
    await page.getByTestId('slide-out-drawer').getByLabel(/block content/i).fill('Nested edit')
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
