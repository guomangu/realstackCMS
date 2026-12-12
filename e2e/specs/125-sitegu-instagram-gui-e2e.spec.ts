import { test, expect } from '@playwright/test'
import { API, trackPageErrors } from '../helpers'

test('siteGu GUI navigates Studio content areas and renders its public site', async ({ page }) => {
  const suffix = Date.now().toString(36), slug = `sitegu-${suffix}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set NEON_TESTER_ADMIN_EMAIL and NEON_TESTER_ADMIN_PASSWORD to run this local UI smoke test.')
  const credentials = { email, password }
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(credentials) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const adminFetch = (path: string, method: string, body?: string) => fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body })
  try {
    const site = await adminFetch('/api/v1/admin/sites', 'POST', JSON.stringify({ slug, name: 'siteGu', defaultLocale: 'fr', locales: ['fr'] }))
    expect([201, 409]).toContain(site.status)
    expect((await adminFetch(`/api/v1/admin/sites/${slug}/recipes/social-community/apply`, 'POST', '{}')).ok).toBeTruthy()
    await adminFetch(`/api/v1/admin/sites/${slug}/pages`, 'POST', JSON.stringify({ slug: 'home', path: '/', title: 'siteGu', status: 'published', locale: 'fr', tree: [] }))
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`) })
    page.on('requestfailed', request => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') failures.push(`${request.failure()?.errorText} ${request.url()}`) })
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill(email)
    await page.getByPlaceholder('••••••••').fill(password)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    await page.goto(`/studio/${slug}/canvas`); await expect(page.getByText('Réseau Social')).toBeVisible()
    await page.goto(`/studio/${slug}/social`)
    await expect(page.locator('main').first()).toBeVisible()
    for (const route of ['/entities', '/taxonomies', '/media', '/content/post', '/pages']) {
      await page.goto(`/studio/${slug}${route}`)
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('h1').first()).toBeVisible()
    }
    await page.goto(`/studio/${slug}/content/post`)
    await page.getByRole('button', { name: /nouvelle fiche/i }).click()
    await page.getByLabel('Title').fill('siteGu Instagram QA')
    await page.getByLabel('Body').fill('Notre premier post photo dans le fil siteGu.')
    await page.getByRole('button', { name: 'Créer', exact: true }).click()
    await page.getByRole('button', { name: /Ouvrir sitegu-instagram-qa/i }).click()
    await page.getByRole('button', { name: 'Publier', exact: true }).click()
    const published = await adminFetch(`/api/v1/cms/${slug}/post?status=all`, 'GET')
    const documents = await published.json() as { items: { slug: string; status: string; data: { title?: string } }[] }
    const created = documents.items.find(item => item.data.title === 'siteGu Instagram QA')
    expect(created?.status).toBe('published')
    await page.goto(`/s/${slug}/posts/${created?.slug}`)
    await expect(page.getByText('siteGu Instagram QA').first()).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally {
    await adminFetch(`/api/v1/admin/sites/${slug}`, 'DELETE')
  }
})
