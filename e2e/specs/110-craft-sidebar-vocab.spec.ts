import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Craft sidebar preserves navigation vocabulary and command launcher', async ({ page }) => {
  const slug = `craft-sidebar-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Sidebar E2E' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], serverErrors: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    page.on('response', r => { if (r.status() >= 500) serverErrors.push(r.url()) })
    await page.goto(`/studio/${slug}/entries`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar).toBeVisible()
    for (const label of ['Entries', 'Categories', 'Assets', 'Modelling', 'Settings']) await expect(sidebar.getByText(label, { exact: true })).toBeVisible()
    await page.keyboard.press('Meta+k'); await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    for (const [label, route] of [['Entries', 'entries'], ['Categories', 'categories'], ['Assets', 'assets'], ['Modelling', 'modelling'], ['Settings', 'settings']]) {
      await sidebar.getByText(label, { exact: true }).click(); await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}`))
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(serverErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
