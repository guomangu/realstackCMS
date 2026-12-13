import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft sidebar preserves navigation vocabulary and command launcher', async ({ page }) => {
  const slug = `craft-sidebar-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Sidebar E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [] }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], serverErrors: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    page.on('response', r => { if (r.status() >= 500) serverErrors.push(r.url()) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/entities`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar).toBeVisible()
    for (const label of ['Entrées', 'Articles', 'Catégories', 'Ressources / Assets', 'Types de contenu', 'Paramètres']) await expect(sidebar.getByText(label, { exact: true }).first()).toBeVisible()
    await page.keyboard.press('Meta+k'); await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    for (const [label, route] of [['Articles', 'content/article'], ['Catégories', 'taxonomies'], ['Ressources / Assets', 'media'], ['Types de contenu', 'entities'], ['Paramètres', 'settings']]) {
      await sidebar.getByRole('link', { name: label }).click(); await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}`)); await page.goto(`/studio/${slug}/entities`)
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(serverErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
