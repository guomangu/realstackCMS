import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupPlatformSite, type PlatformCleanup } from '../helpers-content-platform'

test('Content staging diffs and promotes the changed CMS snapshot', async ({ page }) => {
  const slug = `staging-${Date.now().toString(36)}`, fixture: PlatformCleanup = { slug, entities: [], documents: [], persistedQueries: [], snapshots: [] }
  await loginFirstE2EUser(page)
  try {
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Staging E2E' }) })
    expect(site.status()).toBe(201); fixture.siteId = (await site.json() as { id: string }).id
    const entity = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Title', fieldType: 'string' }] }) })
    expect(entity.status()).toBe(201); fixture.entities.push('article')
    const created = await apiFetch(`/api/v1/cms/${slug}/article`, { method: 'POST', body: JSON.stringify({ slug: 'p60-staging-entry', data: { title: 'P60 draft version' }, status: 'draft' }) })
    expect(created.status()).toBe(201)
    const document = await created.json() as { id: string }
    fixture.documents.push({ uid: 'article', id: document.id })
    const capture = async (environment: string) => {
      const response = await apiFetch(`/api/v1/admin/sites/${slug}/staging/snapshot`, { method: 'POST', body: JSON.stringify({ environment }) })
      expect(response.status()).toBe(201)
      const snapshot = await response.json() as { id: string; content: Record<string, unknown> }
      fixture.snapshots.push(snapshot.id); return snapshot
    }
    const draft = await capture('draft')
    expect(JSON.stringify(draft.content)).toContain('P60 draft version')
    expect((await apiFetch(`/api/v1/cms/${slug}/article/${document.id}`, { method: 'PATCH', body: JSON.stringify({ data: { title: 'P60 staging revision' } }) })).status()).toBe(200)
    const staging = await capture('staging')
    const diffResponse = await apiFetch(`/api/v1/admin/sites/${slug}/staging/diff?from=${draft.id}&to=${staging.id}`)
    expect(diffResponse.status()).toBe(200)
    const diff = (await diffResponse.json() as { items: { entityUid: string; from: unknown; to: unknown }[] }).items
    expect(diff).toHaveLength(1); expect(diff[0].entityUid).toBe('article')
    expect(JSON.stringify(diff[0].from)).toContain('P60 draft version'); expect(JSON.stringify(diff[0].to)).toContain('P60 staging revision')
    const promoted = await apiFetch(`/api/v1/admin/sites/${slug}/staging/promote`, { method: 'POST', body: JSON.stringify({ snapshotId: staging.id, targetEnvironment: 'production' }) })
    expect(promoted.status()).toBe(200); fixture.snapshots.push((await promoted.json() as { snapshotId: string }).snapshotId)
    const environments = await apiFetch(`/api/v1/admin/sites/${slug}/staging/environments`)
    expect(environments.status()).toBe(200)
    const production = (await environments.json() as { items: { environment: string; content: Record<string, unknown> }[] }).items.find(item => item.environment === 'production')
    expect(JSON.stringify(production?.content)).toContain('P60 staging revision')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/entries`)
    await page.getByRole('button', { name: 'Search Studio features', exact: true }).click()
    const launcher = page.getByRole('dialog', { name: 'Search Studio features' })
    await expect(launcher).toBeVisible()
    await launcher.getByRole('button', { name: 'Préproduction · Studio', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/staging$`))
    await expect(page.getByText('Content Staging', { exact: true })).toBeVisible()
    await expect(page.getByText('Draft → staging → production diff', { exact: true })).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { if (fixture.siteId) await cleanupPlatformSite(fixture) }
})
