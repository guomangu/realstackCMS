import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { seedDrupalCanvasSite } from '../helpers-canvas'

const newSlug = () => `code-lab-${Date.now().toString(36)}`
test('API Code Component preview renders sanitized template', async () => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const preview = await apiFetch(`/api/v1/admin/sites/${site}/canvas-components/custom%2Fe2e-banner/preview`, {
    method: 'POST', body: JSON.stringify({ props: { title: 'Hello Lab' } }),
  })
  expect(preview.status()).toBe(200)
  const result = await preview.json() as { html?: string }
  expect(result.html).toContain('Hello Lab')
})

test('Studio /studio/:site/code-components displays saved custom/e2e-banner', async ({ page }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${site}/code-components`)
  await expect(page).toHaveURL(new RegExp(`/studio/${site}/code-components$`))
  await expect(page.getByRole('heading', { name: 'Lab des composants code', exact: true })).toBeVisible()
  await expect(page.getByText(/custom\/e2e-banner|E2E Banner/).first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
