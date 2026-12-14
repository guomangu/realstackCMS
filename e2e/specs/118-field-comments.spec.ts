import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupFieldComments, type FieldCommentFixture } from '../helpers-field-comments'

test('Field comments can be added, resolved, and queried as mentions', async ({ page }) => {
  const slug = `field-comments-${Date.now().toString(36)}`, fixture: FieldCommentFixture = { slug, entityUid: 'article', entrySlug: 'field-comments-entry' }
  await loginFirstE2EUser(page)
  try {
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Field Comments E2E' }) })
    expect(site.status()).toBe(201); fixture.siteId = (await site.json() as { id: string }).id
    const entity = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Title', fieldType: 'string' }] }) })
    expect(entity.status()).toBe(201)
    const created = await apiFetch(`/api/v1/cms/${slug}/article`, { method: 'POST', body: JSON.stringify({ slug: 'field-comments-entry', data: { title: 'Field comments entry' }, status: 'draft' }) })
    expect(created.status()).toBe(201); fixture.documentId = (await created.json() as { id: string }).id
    const errors = trackPageErrors(page), consoleErrors: string[] = [], serverErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 500) serverErrors.push(response.url()) })
    await page.goto(`/studio/${slug}/content/article`)
    await page.getByRole('button', { name: 'Ouvrir field-comments-entry', exact: true }).click()
    await page.getByRole('button', { name: 'Comments · 0', exact: true }).click()
    await page.getByLabel('Comment on title', { exact: true }).fill('Please clarify this title @editor')
    const posted = page.waitForResponse(response => response.url().endsWith(`/documents/${fixture.documentId}/comments`) && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Add comment', exact: true }).click()
    expect((await posted).status()).toBe(201)
    await expect(page.getByText('Admin: Please clarify this title @editor', { exact: true })).toBeVisible()
    const mentions = await apiFetch(`/api/v1/admin/sites/${slug}/mentions?user=editor`)
    expect(mentions.status()).toBe(200)
    expect((await mentions.json() as { items: { document_id: string; mentions_json: string[] }[] }).items).toContainEqual(expect.objectContaining({ document_id: fixture.documentId, mentions_json: ['editor'] }))
    const resolved = page.waitForResponse(response => response.url().includes(`/documents/${fixture.documentId}/comments/`) && response.url().endsWith('/resolve') && response.request().method() === 'PATCH')
    await page.getByRole('button', { name: 'Resolve', exact: true }).click()
    expect((await resolved).status()).toBe(200); await expect(page.getByText('Resolved', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Comments · 0', exact: true })).toBeVisible()
    const remaining = await apiFetch(`/api/v1/admin/sites/${slug}/mentions?user=editor`)
    expect(remaining.status()).toBe(200); expect((await remaining.json() as { items: unknown[] }).items).toHaveLength(0)
    await page.reload(); await page.getByRole('button', { name: 'Ouvrir field-comments-entry', exact: true }).click()
    await page.getByRole('button', { name: 'Comments · 0', exact: true }).click()
    await expect(page.getByText('Resolved', { exact: true })).toBeVisible()
    const mentionsAfterReload = await apiFetch(`/api/v1/admin/sites/${slug}/mentions?user=editor`)
    expect((await mentionsAfterReload.json() as { items: unknown[] }).items).toHaveLength(0)
    const persisted = await apiFetch(`/api/v1/admin/sites/${slug}/documents/${fixture.documentId}/comments?fieldName=title`)
    expect(persisted.status()).toBe(200)
    expect((await persisted.json() as { items: { resolved: boolean }[] }).items).toContainEqual(expect.objectContaining({ resolved: true }))
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(serverErrors).toEqual([])
  } finally { if (fixture.siteId) await cleanupFieldComments(fixture) }
})
