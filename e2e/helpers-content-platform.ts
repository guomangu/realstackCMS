import { expect } from '@playwright/test'
import postgres from 'postgres'
import { apiFetch } from './helpers'

export type PlatformCleanup = {
  slug: string
  siteId?: string
  entities: string[]
  documents: { uid: string; id: string }[]
  persistedQueries: string[]
  snapshots: string[]
}

export async function cleanupPlatformSite(fixture: PlatformCleanup): Promise<void> {
  const { slug, siteId, entities, documents, persistedQueries, snapshots } = fixture
  for (const doc of documents) {
    const r = await apiFetch(`/api/v1/cms/${slug}/${encodeURIComponent(doc.uid)}/${encodeURIComponent(doc.id)}`, { method: 'DELETE' })
    expect([200, 404]).toContain(r.status())
  }
  for (const id of persistedQueries) {
    const r = await apiFetch(`/api/v1/admin/sites/${slug}/persisted-queries/${encodeURIComponent(id)}`, { method: 'DELETE' })
    expect([200, 404]).toContain(r.status())
  }
  if (snapshots.length) {
    const url = process.env.E2E_DATABASE_URL
    expect(url, 'E2E_DATABASE_URL must target the isolated test database').toMatch(/^postgres(?:ql)?:\/\/(?:[^/@]+@)?(?:127\.0\.0\.1|localhost)(?::\d+)?\//)
    expect(siteId).toBeTruthy()
    const db = postgres(url!, { max: 1 })
    try {
      for (const id of snapshots) {
        const rows = await db`DELETE FROM cms_staging_releases WHERE site_id = ${siteId!} AND id = ${id} RETURNING id`
        expect(rows.length).toBe(1)
      }
    } finally { await db.end() }
  }
  for (const uid of entities) {
    const r = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types/${encodeURIComponent(uid)}`, { method: 'DELETE' })
    expect([200, 404]).toContain(r.status())
  }
  for (const uid of new Set([...entities, ...documents.map(doc => doc.uid)])) {
    const r = await apiFetch(`/api/v1/cms/${slug}/${encodeURIComponent(uid)}?status=all&limit=100`, { method: 'GET' })
    if (r.status() === 200) expect((await r.json() as { items: unknown[] }).items).toHaveLength(0)
    else expect(r.status()).toBe(404)
  }
  const [types, queries, stages, media] = await Promise.all([
    apiFetch(`/api/v1/admin/sites/${slug}/entity-types`), apiFetch(`/api/v1/admin/sites/${slug}/persisted-queries`),
    apiFetch(`/api/v1/admin/sites/${slug}/staging/environments`), apiFetch(`/api/v1/cms/${slug}/media?limit=100`),
  ])
  expect(types.status()).toBe(200); expect((await types.json() as { items: unknown[] }).items).toHaveLength(0)
  expect(queries.status()).toBe(200); expect((await queries.json() as { items: unknown[] }).items).toHaveLength(0)
  expect(stages.status()).toBe(200); expect((await stages.json() as { items: unknown[] }).items).toHaveLength(0)
  expect(media.status()).toBe(200); expect((await media.json() as { items: unknown[] }).items).toHaveLength(0)
  const removed = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
  expect([200, 404]).toContain(removed.status())
  expect((await apiFetch(`/api/v1/admin/sites/${slug}`)).status()).toBe(404)
}
