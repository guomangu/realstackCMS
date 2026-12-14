import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { randomUUID } from 'node:crypto'

test('Craft harmonization persists views, drafts, layouts, and dynamic navigation', async ({ page }) => {
  const slug = `craft-harmonized-${Date.now().toString(36)}`, entity = 'article', docId = randomUUID()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Harmonization E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: entity, displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'body', label: 'Body', fieldType: 'text' }] }) })).status()).toBe(201)
    const view = await apiFetch(`/api/v1/admin/sites/${slug}/craft/views`, { method: 'POST', body: JSON.stringify({ entityUid: entity, name: 'E2E saved view', config: { columns: ['title', 'status'], filters: { status: 'draft' } } }) })
    expect(view.ok).toBeTruthy(); const savedView = await view.json() as { name: string }
    const viewRead = await apiFetch(`/api/v1/admin/sites/${slug}/craft/views`)
    expect(viewRead.ok).toBeTruthy(); expect(JSON.stringify(await viewRead.json())).toContain(savedView.name)
    const draft = await apiFetch(`/api/v1/admin/sites/${slug}/craft/documents/${docId}/draft`, { method: 'PUT', body: JSON.stringify({ name: 'E2E draft', isAutosave: false, content: { body: 'Saved content' } }) })
    expect(draft.ok).toBeTruthy()
    const draftRead = await apiFetch(`/api/v1/admin/sites/${slug}/craft/documents/${docId}/draft`)
    expect(draftRead.ok).toBeTruthy(); expect(JSON.stringify(await draftRead.json())).toContain('E2E draft')
    const layout = await apiFetch(`/api/v1/admin/sites/${slug}/craft/entities/${entity}/layout`, { method: 'PUT', body: JSON.stringify({ fields: [{ name: 'body', tabName: 'Content', widthPct: 50 }] }) })
    expect(layout.ok).toBeTruthy()
    const layoutRead = await apiFetch(`/api/v1/admin/sites/${slug}/craft/entities/${entity}/layout`)
    expect(layoutRead.ok).toBeTruthy(); expect(JSON.stringify(await layoutRead.json())).toContain('Content')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/entities`)
    const sidebar = page.getByTestId('craft-sidebar')
    await expect(sidebar.getByRole('button', { name: 'Entrées', exact: true })).toBeVisible()
    await page.keyboard.press('Meta+k')
    const launcher = page.getByRole('dialog')
    await expect(launcher).toBeVisible()
    for (const atelier of ['Flux visuels', 'Correspondance API', 'Identité visuelle']) await expect(launcher.getByText(atelier, { exact: true })).toBeVisible()
    await launcher.getByPlaceholder('Rechercher une page ou une action…').fill('Correspondance API')
    await expect(launcher.getByText('Correspondance API', { exact: true })).toBeVisible()
    await expect(launcher.getByText('Flux visuels', { exact: true })).toHaveCount(0)
    await launcher.getByRole('button', { name: 'Correspondance API · Studio', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/api-mapper$`))
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
