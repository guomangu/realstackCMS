import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupCraftSite } from '../helpers-craft-fixture'

test('Craft Control Panel navigation, dashboard, and hubs stay accessible', async ({ page }) => {
  const slug = `craft-cp-${Date.now().toString(36)}`
  await registerFirstUser()
  await loginFirstE2EUser(page)
  let siteCreated = false
  try {
    const created = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft CP E2E' }) })
    expect(created.status()).toBe(201); siteCreated = true
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [] }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], notFound: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() === 404) notFound.push(response.url()) })
    await page.goto(`/studio/${slug}/dashboard`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar).toBeVisible()
    await expect(sidebar.getByRole('heading', { name: 'Queue Monitor' })).toBeVisible()
    await expect(sidebar.getByRole('button', { name: 'User menu' })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: 'Tableau de bord' })).toHaveAttribute('aria-current', 'page')
    const collapse = sidebar.getByRole('button', { name: 'Toggle sidebar width' })
    await collapse.click(); await expect(collapse).toHaveAttribute('aria-expanded', 'false')
    await collapse.click(); await expect(collapse).toHaveAttribute('aria-expanded', 'true')
    const assets = sidebar.getByRole('button', { name: 'Ressources / Assets' })
    await assets.click(); await expect(sidebar.getByRole('link', { name: 'Médiathèque' })).toHaveCount(0)
    await assets.click(); await expect(sidebar.getByRole('link', { name: 'Médiathèque' })).toBeVisible()
    await sidebar.getByRole('button', { name: 'Changer de site' }).click()
    await expect(sidebar.getByRole('button', { name: `Ouvrir le site Craft CP E2E` })).toBeVisible()
    await sidebar.getByRole('button', { name: `Ouvrir le site Craft CP E2E` }).click()
    await sidebar.getByRole('button', { name: 'User menu' }).click()
    await expect(sidebar.getByRole('menuitem', { name: 'Profil et réglages' })).toBeVisible()
    await page.keyboard.press('Control+k')
    await expect(page.getByRole('dialog', { name: 'Search Studio features' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.goto(`/studio/${slug}/entities`)
    for (const group of ['Entrées', 'Catégories', 'Ressources / Assets']) {
      await expect(sidebar.getByRole('button', { name: group })).toBeVisible()
    }
    for (const [label, route] of [['Articles', 'content/article'], ['Catégories', 'taxonomies'], ['Médiathèque', 'media'], ['Types de contenu', 'entities'], ['Réglages', 'settings']]) {
      await sidebar.getByRole('link', { name: label }).click()
      await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}`))
      await expect(page.locator('h1').first()).toBeVisible()
    }
    await page.goto(`/studio/${slug}/utilities`)
    await expect(page.getByRole('link', { name: 'Santé & Diagnostics' })).toBeVisible()
    await page.goto(`/studio/${slug}/settings`)
    for (const block of ['Système', 'Contenu & Modélisation', 'Outils IA & Canaux']) {
      await expect(page.getByRole('button', { name: block })).toBeVisible()
    }
    for (const route of ['components', 'media', 'workflows', 'audit-logs', 'transfer', 'end-users']) {
      await page.goto(`/studio/${slug}/${route}`)
      await expect(page.locator('h1').first()).toBeVisible()
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(notFound).toEqual([])
  } finally { if (siteCreated) await cleanupCraftSite(slug) }
})
