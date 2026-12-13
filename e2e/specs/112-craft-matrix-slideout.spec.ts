import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { createCraftDocument, createCraftEntity, withCraftSite } from '../helpers-craft-fixture'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft Matrix blocks preserve ordering and nested editing actions', async ({ page }) => {
  const slug = `craft-matrix-${Date.now().toString(36)}`, docSlug = `matrix-${Date.now().toString(36)}`
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  await withCraftSite(slug, 'Craft Matrix E2E', async () => {
    await test.step('seed and open matrix editor', async () => {
      await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [{ name: 'body', label: 'Body', fieldType: 'matrix' }])
      await createCraftDocument(slug, 'article', docSlug, { body: [] })
      await loginFirstE2EUser(page)
      await page.goto(`/studio/${slug}/content/article`)
      await page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }).click()
    })
    const blocks = page.getByTestId('matrix-block')
    await test.step('add, reorder, disable, and duplicate blocks', async () => {
      await page.getByRole('button', { name: '+ heading_text', exact: true }).click()
      await page.getByRole('button', { name: '+ quote', exact: true }).click()
      await expect(blocks).toHaveCount(2)
      await blocks.nth(1).getByRole('button', { name: 'Move up', exact: true }).click()
      await expect(blocks.nth(0)).toContainText('quote'); await expect(blocks.nth(1)).toContainText('heading_text')
      await blocks.first().getByRole('button', { name: 'Disable', exact: true }).click()
      await expect(blocks.first().getByRole('button', { name: 'Enable', exact: true })).toBeVisible()
      await blocks.first().getByRole('button', { name: 'Duplicate', exact: true }).click(); await expect(blocks).toHaveCount(3)
    })
    const drawer = page.getByTestId('slide-out-drawer')
    await test.step('open nested item editor', async () => {
      await blocks.last().getByRole('button', { name: 'Edit nested item', exact: true }).click()
    })
    await test.step('show nested item editor', async () => { await expect(drawer).toBeVisible() })
    const content = drawer.getByLabel('Block content', { exact: true })
    await test.step('edit nested content', async () => { await content.fill('Nested edit'); await expect(content).toHaveValue('Nested edit') })
    await test.step('close nested editor', async () => { await drawer.getByRole('button', { name: 'Close × Linked item', exact: true }).click(); await expect(drawer).toBeHidden() })
    await test.step('collapse all blocks', async () => { await page.getByRole('button', { name: 'Collapse all', exact: true }).click(); await expect(blocks).toHaveCount(0) })
    await test.step('expand all blocks', async () => { await page.getByRole('button', { name: 'Expand all', exact: true }).click(); await expect(blocks).toHaveCount(3) })
    expect(errors.length, 'pageerror_count').toBe(0); expect(consoleErrors.length, 'console_error_count').toBe(0)
  })
})
