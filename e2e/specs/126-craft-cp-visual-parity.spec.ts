import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { API, trackPageErrors } from '../helpers'

test('Craft 5 Control Panel visual parity interactions remain clean', async ({ page }) => {
  const slug = `craft-parity-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set NEON_TESTER_ADMIN_EMAIL and NEON_TESTER_ADMIN_PASSWORD to run this local UI smoke test.')
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const adminFetch = (path: string, method: string, body?: string) => fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body })
  try {
    expect((await adminFetch('/api/v1/admin/sites', 'POST', JSON.stringify({ slug, name: 'Craft parity' }))).status).toBe(201)
    expect((await adminFetch(`/api/v1/admin/sites/${slug}/entity-types`, 'POST', JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Title', fieldType: 'string', required: true }] }))).status).toBe(201)
    const form = new FormData()
    form.append('alt', 'Parity image')
    form.append('file', new Blob([readFileSync(resolve(process.cwd(), 'frontend/assets/images/favicon.png'))], { type: 'image/png' }), 'pixel.png')
    const uploaded = await fetch(`${API}/api/v1/cms/${slug}/media`, { method: 'POST', headers: { authorization: `Bearer ${accessToken}` }, body: form })
    expect(uploaded.status).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${message.text()} ${message.location().url}`) })
    page.on('requestfailed', request => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${request.failure()?.errorText} ${request.url()}`) })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill(email)
    await page.getByPlaceholder('••••••••').fill(password)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    for (const module of ['commerce', 'crm', 'flows', 'social', 'utilities', 'settings', 'graphql']) {
      await page.goto(`/studio/${slug}/${module}`)
      await expect(page.getByTestId('craft-sidebar')).toBeVisible()
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('h1').first()).toBeVisible()
    }
    await page.goto(`/studio/${slug}/entities`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar).toBeVisible()
    const toggle = sidebar.getByRole('button', { name: 'Toggle sidebar width' })
    await toggle.click(); await expect(toggle).toContainText('→')
    await toggle.click(); await expect(toggle).toContainText('Réduire la navigation')
    await sidebar.getByRole('link', { name: 'Médiathèque' }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/media`))
    await page.goto(`/studio/${slug}/dashboard`)
    await expect(page.getByText(new RegExp(`Studio.*${slug}`))).toBeVisible()
    await page.goto(`/studio/${slug}/content/article`)
    await expect(page.getByLabel('Sources des entrées')).toBeVisible()
    await page.getByRole('button', { name: 'Structure', exact: true }).click()
    await page.getByRole('button', { name: 'Tableau', exact: true }).click()
    await page.goto(`/studio/${slug}/media`)
    await page.getByRole('button', { name: 'Détails', exact: true }).click()
    await page.getByRole('button', { name: /éditer l’image/i }).click()
    await expect(page.getByText('Éditeur d’image')).toBeVisible()
    await page.getByText('Appliquer les modifications', { exact: true }).click()
    await page.getByRole('button', { name: 'Fermer' }).click()
    await sidebar.getByRole('button', { name: 'User menu' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.getByRole('menuitem', { name: 'Dark' }).click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('craft-theme-mode'))).toBe('dark')
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally { await adminFetch(`/api/v1/admin/sites/${slug}`, 'DELETE') }
})
