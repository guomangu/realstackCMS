import { test, expect } from '@playwright/test'
import { API, trackPageErrors } from '../helpers'

test('Releases Pro, visual edit overlay and project configuration diff/sync', async ({ page }) => {
  const slug = `dx-pro-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email, 'NEON_TESTER_ADMIN_EMAIL must be configured for E2E').toBeTruthy()
  expect(password, 'NEON_TESTER_ADMIN_PASSWORD must be configured for E2E').toBeTruthy()
  const auth = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(auth.status).toBe(200)
  const { accessToken } = await auth.json() as { accessToken: string }
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  try {
    expect((await api('/api/v1/admin/sites', 'POST', { slug, name: 'DX Pro E2E' })).status).toBe(201)
    expect((await api(`/api/v1/admin/sites/${slug}/entity-types`, 'POST', { uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Title', fieldType: 'string' }] })).status).toBe(201)
    const created = await api(`/api/v1/cms/${slug}/article`, 'POST', { data: { title: 'Preview article' }, slug: 'preview-article', status: 'draft' })
    expect(created.status).toBe(201)
    const document = await created.json() as { id: string }
    const release = await api(`/api/v1/admin/sites/${slug}/releases`, 'POST', { name: 'Pro release' })
    expect(release.ok).toBeTruthy()
    const releaseData = await release.json() as { id: string }
    expect((await api(`/api/v1/admin/sites/${slug}/releases/${releaseData.id}/items`, 'POST', { entityUid: 'article', docRowId: document.id })).ok).toBeTruthy()
    expect((await api(`/api/v1/admin/sites/${slug}/releases/${releaseData.id}/publish`, 'POST', {})).ok).toBeTruthy()
    const published = await api(`/api/v1/cms/${slug}/article/preview-article?status=all`)
    expect(((await published.json()) as { status: string }).status).toBe('published')
    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    const configCalls: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('requestfailed', request => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${request.failure()?.errorText} ${request.url()}`) })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
    page.on('request', request => { if (request.url().includes('/project-config')) configCalls.push(`${request.method()} ${request.url()}`) })
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email)
    await page.getByPlaceholder('••••••••').fill(password); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    await page.goto(`/studio/${slug}/releases`); await expect(page.locator('main').first()).toBeVisible()
    await expect(page.getByText('Pro release')).toBeVisible()
    await page.goto(`/studio/${slug}/content/article`)
    await page.getByRole('button', { name: 'Aperçu live (édition visuelle)' }).click()
    const preview = page.getByTestId('live-preview'); await expect(preview).toBeVisible()
    await page.getByRole('button', { name: 'Visual Edit Overlays' }).click()
    await expect(page.getByRole('button', { name: 'Visual Edit Overlays' })).toContainText('Surlignages actifs')
    await page.getByRole('button', { name: 'Ouvrir preview-article' }).click()
    await expect(page.getByRole('button', { name: 'Activer l’aperçu fractionné' })).toBeVisible()
    await page.getByRole('button', { name: 'Activer l’aperçu fractionné' }).click()
    await expect(page.getByText('Fermer le split')).toBeVisible()
    await page.goto(`/studio/${slug}/utilities`)
    await expect(page.locator('main').first()).toBeVisible()
    await expect(page.getByText('Diff et synchronisation de configuration')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Exporter le snapshot' })).toBeEnabled()
    await page.getByRole('button', { name: 'Exporter le snapshot' }).click()
    await expect(page.getByText('Snapshot de configuration prêt à exporter.')).toBeVisible()
    await page.getByRole('button', { name: 'Prévisualiser le diff' }).click()
    await expect(page.getByText('Diff prêt à examiner.')).toBeVisible()
    await page.getByRole('button', { name: 'Appliquer la configuration' }).click()
    await expect(page.getByText('Configuration appliquée.')).toBeVisible()
    expect(configCalls.some(call => call.includes('/project-config'))).toBe(true)
    expect(configCalls.some(call => call.includes('/project-config') && /diff/i.test(call))).toBe(true)
    expect(configCalls.some(call => call.includes('/project-config') && /sync|apply/i.test(call))).toBe(true)
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally { await api(`/api/v1/admin/sites/${slug}`, 'DELETE') }
})
