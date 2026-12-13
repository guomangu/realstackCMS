import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft field layout designer configures tabs, widths, rules, and reusable fields', async ({ page }) => {
  const slug = `craft-layout-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Layout E2E' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/settings/fields`)
    const designer = page.getByTestId('field-layout-designer')
    await expect(designer).toBeVisible()
    for (const tab of ['Content', 'SEO', 'Settings']) await expect(designer.getByRole('tab', { name: tab })).toBeVisible()
    await designer.getByRole('tab', { name: 'Content' }).click()
    for (const width of ['25%', '50%', '75%', '100%']) {
      await designer.getByRole('button', { name: width, exact: true }).click()
      await expect(designer.getByTestId('selected-field')).toHaveAttribute('data-width', width)
    }
    await designer.getByRole('button', { name: /conditional visibility/i }).click()
    await expect(designer.getByTestId('visibility-rule')).toBeVisible()
    await designer.getByRole('button', { name: /instantiate reusable field/i }).click()
    await expect(designer.getByText(/reusable field/i)).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
