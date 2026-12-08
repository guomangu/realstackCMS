import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Craft Sources, field layout, asset editor, and dark mode render cleanly', async ({ page }) => {
  const slug = `craft-sources-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Sources E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [] }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/entries`)
    await expect(page.getByText('Sources', { exact: true })).toBeVisible()
    for (const view of ['Structure', 'Inline']) {
      await page.getByRole('button', { name: view, exact: true }).click()
      await expect(page.getByTestId('entry-index')).toHaveAttribute('data-view', view.toLowerCase())
    }
    await page.goto(`/studio/${slug}/settings/fields`)
    const layout = page.getByTestId('field-layout-designer')
    await expect(layout).toBeVisible()
    for (const label of ['Tabs', 'Fields', 'Widths', 'Conditional visibility']) await expect(layout.getByText(label, { exact: false }).first()).toBeVisible()
    await page.goto(`/studio/${slug}/assets`)
    await page.getByRole('button', { name: /edit image/i }).first().click()
    await expect(page.getByTestId('asset-image-editor')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /dark mode|mode sombre/i }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
