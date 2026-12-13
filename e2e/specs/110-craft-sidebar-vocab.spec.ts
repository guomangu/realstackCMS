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
    await expect(sidebar.getByRole('button', { name: 'Entrées', exact: true })).toBeVisible()
    await expect(sidebar.getByRole('button', { name: 'Ressources / Assets', exact: true })).toBeVisible()
    for (const label of ['Catégories', 'Médiathèque', 'Types de contenu', 'Réglages']) await expect(sidebar.getByRole('link', { name: label, exact: true })).toBeVisible()
    await page.keyboard.press('Control+k'); const launcher = page.getByRole('dialog', { name: 'Search Studio features' }); await expect(launcher).toBeVisible()
    for (const label of ['Flux visuels', 'Correspondance API', 'Identité visuelle']) await expect(launcher.getByText(label, { exact: true })).toBeVisible()
    await page.keyboard.press('Escape'); await expect(launcher).toBeHidden()
    const articlePath = `/studio/${slug}/content/article`
    const articleLink = sidebar.getByRole('link', { name: 'Articles', exact: true })
    await expect(articleLink).toHaveAttribute('href', articlePath)
    await expect(articleLink).toBeVisible(); await articleLink.click()
    await expect(page).toHaveURL(url => new URL(url).pathname === articlePath); await page.goto(`/studio/${slug}/entities`)
    for (const [label, route] of [['Catégories', 'taxonomies'], ['Médiathèque', 'media'], ['Types de contenu', 'entities'], ['Réglages', 'settings']]) {
      await sidebar.getByRole('link', { name: label, exact: true }).click(); await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}`)); await page.goto(`/studio/${slug}/entities`)
    }
    await page.keyboard.press('Control+k'); await page.getByRole('dialog', { name: 'Search Studio features' }).getByRole('button', { name: 'Entrées · Studio', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/entries$`))
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(serverErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
