import { test, expect } from '@playwright/test'
import { API, registerFirstUser, trackPageErrors } from '../helpers'
import { seedDrupalCanvasSite } from '../helpers-canvas'

const newSlug = () => `breadcrumb-${Date.now().toString(36)}`
test('SSR and browser render article breadcrumbs and full content', async ({ page }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const url = `/s/${site}/articles/article-1`, htmlResponse = await fetch(`${API}${url}`), html = await htmlResponse.text()
  expect(htmlResponse.status).toBe(200); expect(html).toContain('aria-label="Fil d\'Ariane"')
  expect(html).toContain('Accueil'); expect(html).toContain(`<a href="/s/${site}">`)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto(url)
  const breadcrumbs = page.getByRole('navigation', { name: 'Fil d’Ariane' })
  const homeLink = breadcrumbs.getByRole('link', { name: 'Accueil' })
  await expect(homeLink).toHaveAttribute('href', `/s/${site}`)
  await expect(homeLink).toBeVisible()
  await expect(page.getByText(/Actualités|Guides|Tests/).first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
