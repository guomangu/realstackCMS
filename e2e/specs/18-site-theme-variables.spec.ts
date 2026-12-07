import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `theme-vars-${Date.now().toString(36)}`
test('Site theme variables resolve in Canvas, SSR and Studio', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Theme Variables E2E' }) })).status()).toBe(201)
  const pageSeed = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'Accueil', status: 'published', tree: [{ type: 'ui.heading_text', props: { text: '{{var.tagline}}' } }] }) })
  expect(pageSeed.ok).toBeTruthy()
  const theme = await apiFetch(`/api/v1/admin/sites/${temporarySite}/theme`, { method: 'PATCH', body: JSON.stringify({ mode: 'dim', colors: { background: '#1e293b', surface: '#283548', text: '#e2e8f0', border: '#64748b', accent: '#38bdf8' }, variables: { backgroundVideoUrl: 'https://cdn.example.test/hero.mp4', customVars: { tagline: 'Bienvenue Studio' } } }) })
  expect(theme.ok).toBeTruthy()
  const resolved = await (await request.get(`${API}/api/v1/render/${temporarySite}/resolve?path=/`)).json() as { siteTheme?: { mode?: string; colors?: { accent?: string } }; siteVariables?: { backgroundVideoUrl?: string }; resolvedTree?: unknown }
  expect(resolved.siteTheme?.mode).toBe('dim'); expect(resolved.siteTheme?.colors?.accent).toBe('#38bdf8')
  expect(resolved.siteVariables?.backgroundVideoUrl).toBe('https://cdn.example.test/hero.mp4')
  expect(JSON.stringify(resolved.resolvedTree)).toContain('Bienvenue Studio')
  const html = await (await request.get(`${API}/s/${temporarySite}/`)).text()
  expect(html).toContain('data-theme-mode="dim"'); expect(html).toContain('--rs-bg'); expect(html).toContain('<video')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/theme`)
  for (const name of ['Sombre', 'Mi-sombre', 'Clair']) await expect(page.getByRole('button', { name })).toBeVisible()
  await expect(page.getByText('Variables du site')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
