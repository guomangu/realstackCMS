import { expect, type Page } from '@playwright/test'
import postgres from 'postgres'
import { apiFetch } from './helpers'

export type FeatureSite = { slug: string; siteId?: string; feature: 'status' | 'consent' | 'feedback' }

export async function openStudioFeature(page: Page, slug: string, label: string, route: string): Promise<void> {
  await page.goto(`/studio/${slug}/dashboard`)
  await page.getByRole('button', { name: 'Search Studio features' }).click()
  await page.getByRole('textbox', { name: 'Search Studio features' }).fill(label)
  await page.getByRole('button', { name: `${label} · Studio`, exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}$`))
}

export async function cleanupFeatureSite(fixture: FeatureSite): Promise<void> {
  const { slug, siteId, feature } = fixture
  if (!siteId) return
  if (feature === 'feedback') {
    const listing = await apiFetch(`/api/v1/admin/sites/${slug}/feedback`)
    if (listing.status() === 200) {
      for (const post of (await listing.json() as { items: { id: string }[] }).items) {
        expect([200, 404]).toContain((await apiFetch(`/api/v1/admin/sites/${slug}/feedback/${post.id}`, { method: 'DELETE' })).status())
      }
    } else expect(listing.status()).toBe(404)
  }
  const url = process.env.E2E_DATABASE_URL
  expect(url).toMatch(/^postgres(?:ql)?:\/\/postgres:postgres_password@127\.0\.0\.1:5433\/universal_test$/)
  const db = postgres(url!, { max: 1 })
  try {
    expect(await db`SELECT id FROM cms_sites WHERE id=${siteId} AND slug=${slug}`).toHaveLength(1)
    await db.begin(async tx => {
      if (feature === 'status') {
        await tx`DELETE FROM cms_status_updates WHERE site_id=${siteId}`
        await tx`DELETE FROM cms_status_incidents WHERE site_id=${siteId}`
        await tx`DELETE FROM cms_status_components WHERE site_id=${siteId}`
      }
      if (feature === 'consent') {
        await tx`DELETE FROM cms_consent_records WHERE site_id=${siteId}`
        await tx`DELETE FROM cms_consent_cmp WHERE site_id=${siteId}`
      }
      if (feature === 'feedback') {
        await tx`DELETE FROM cms_feedback_votes WHERE post_id IN (SELECT id FROM cms_feedback_posts WHERE site_id=${siteId})`
        await tx`DELETE FROM cms_feedback_posts WHERE site_id=${siteId}`
      }
    })
    const deleted = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
    expect([200, 404]).toContain(deleted.status())
    const site = await db`SELECT deleted_at IS NOT NULL AS soft_deleted FROM cms_sites WHERE id=${siteId} AND slug=${slug}`
    expect(site).toHaveLength(1); expect(site[0].soft_deleted).toBe(true)
  } finally { await db.end() }
}
