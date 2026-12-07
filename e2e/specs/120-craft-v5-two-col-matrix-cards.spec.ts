import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Craft 5 editor, Matrix modes, sidebar, and Element Index views', async ({ page }) => {
  const slug = `craft-v5-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft v5 E2E' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], serverErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 500) serverErrors.push(response.url()) })
    await page.goto(`/studio/${slug}/entries`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar).toBeVisible()
    await page.getByRole('button', { name: /new entry/i }).click()
    await expect(page.getByTestId('entry-editor-main')).toBeVisible()
    await expect(page.getByTestId('entry-details-pane')).toBeVisible()
    await expect(page.getByTestId('entry-editor')).toHaveAttribute('data-layout', 'two-column')
    for (const mode of ['Blocs', 'Cartes', 'Index']) {
      await page.getByRole('button', { name: mode, exact: true }).click()
      await expect(page.getByTestId('matrix-editor')).toHaveAttribute('data-mode', mode.toLowerCase())
    }
    await sidebar.getByRole('button', { name: /collapse sidebar/i }).click()
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true')
    await page.goto(`/studio/${slug}/entries`)
    for (const view of ['Tableau', 'Cartes']) {
      await page.getByRole('button', { name: view, exact: true }).click()
      await expect(page.getByTestId('element-index')).toHaveAttribute('data-view', view.toLowerCase())
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(serverErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
