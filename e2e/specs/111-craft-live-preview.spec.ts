import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { createCraftDocument, createCraftEntity, withCraftSite } from '../helpers-craft-fixture'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft split preview reflects the selected target, device, and edited draft', async ({ page }) => {
  const slug = `craft-preview-${Date.now().toString(36)}`, docSlug = `preview-${Date.now().toString(36)}`
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  await withCraftSite(slug, 'Craft Preview E2E', async () => {
    await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [{ name: 'title', label: 'Title', fieldType: 'string' }])
    await createCraftDocument(slug, 'article', docSlug, { title: 'Seed preview title' })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/content/article`)
    await page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }).click()
    await page.getByRole('button', { name: 'Activer l’aperçu fractionné', exact: true }).click()
    const previewText = (target: string, device: string) => page.getByText(`${target} · ${device}`, { exact: true })
    await expect(previewText('Page dédiée', 'Desktop')).toBeVisible()
    for (const target of ['Carte', 'Résultats', 'Page dédiée']) {
      await page.getByRole('button', { name: target, exact: true }).click()
      await expect(previewText(target, 'Desktop')).toBeVisible()
    }
    for (const device of ['Tablette', 'Mobile', 'Desktop']) {
      await page.getByRole('button', { name: device, exact: true }).click()
      await expect(previewText('Page dédiée', device)).toBeVisible()
    }
    await page.getByLabel('Title', { exact: true }).fill('Draft preview updated')
    await expect(page.getByText('{"title":"Draft preview updated"}', { exact: true })).toBeVisible()
    expect(errors.length, 'pageerror_count').toBe(0); expect(consoleErrors.length, 'console_error_count').toBe(0)
  })
})
