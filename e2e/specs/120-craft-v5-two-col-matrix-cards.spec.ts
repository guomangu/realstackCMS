import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupCraftSite, createCraftDocument, createCraftEntity } from '../helpers-craft-fixture'

test('Craft 5 editor, Matrix modes, sidebar, and Element Index views', async ({ page }) => {
  const slug = `craft-v5-${Date.now().toString(36)}`
  await registerFirstUser()
  await loginFirstE2EUser(page)
  let siteCreated = false
  try {
    const created = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft v5 E2E' }) })
    expect(created.status()).toBe(201); siteCreated = true
    await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [
      { name: 'title', label: 'Title', fieldType: 'string' },
      { name: 'blocks', label: 'Blocks', fieldType: 'matrix' },
    ])
    const entrySlug = 'p59-matrix-entry'
    await createCraftDocument(slug, 'article', entrySlug, {
      title: 'P59 Matrix fixture',
      blocks: [{ id: 'p59-matrix-block', type: 'heading_text', enabled: true, content: 'P59 matrix block' }],
    })
    const errors = trackPageErrors(page), consoleErrors: string[] = [], serverErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 500) serverErrors.push(response.url()) })
    await page.goto(`/studio/${slug}/entries`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: /Articles Collection/ }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/content/article$`))
    await page.getByRole('button', { name: '+ Nouvelle fiche', exact: true }).click()
    await expect(page.getByText('+ Nouveau « Articles »', { exact: true })).toBeVisible()
    await page.getByLabel('Title', { exact: true }).fill('P59 UI entry')
    await page.getByRole('button', { name: 'Créer', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Ouvrir p59-ui-entry' })).toBeVisible()
    await page.getByRole('button', { name: `Ouvrir ${entrySlug}` }).click()
    const matrix = page.locator('[data-craft-field="blocks"]')
    const blocksMode = matrix.getByRole('button', { name: 'Blocs', exact: true })
    const cardsMode = matrix.getByRole('button', { name: 'Cartes', exact: true })
    const indexMode = matrix.getByRole('button', { name: 'Index', exact: true })
    await expect(blocksMode).toHaveAttribute('aria-pressed', 'true')
    await cardsMode.click()
    await expect(cardsMode).toHaveAttribute('aria-pressed', 'true')
    await expect(matrix.getByText('● Cartes', { exact: true })).toBeVisible()
    await expect(matrix.getByText('P59 matrix block', { exact: true })).toBeVisible()
    await indexMode.click()
    await expect(indexMode).toHaveAttribute('aria-pressed', 'true')
    await expect(matrix.getByText('● Index', { exact: true })).toBeVisible()
    await expect(matrix.getByText('heading_text · P59 matrix block', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Fermer', exact: true }).click()
    const collapse = sidebar.getByRole('button', { name: 'Toggle sidebar width' })
    await expect(collapse).toContainText('Réduire la navigation')
    await collapse.click()
    await expect(collapse).toContainText('→')
    await collapse.click()
    await expect(collapse).toContainText('Réduire la navigation')
    await page.getByRole('button', { name: 'Tableau', exact: true }).click()
    await expect(page.getByRole('button', { name: `Ouvrir ${entrySlug}` })).toBeVisible()
    await page.getByRole('button', { name: 'Cartes', exact: true }).click()
    await expect(page.getByText(entrySlug, { exact: true })).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(serverErrors).toEqual([])
  } finally { if (siteCreated) await cleanupCraftSite(slug) }
})
