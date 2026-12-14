import { expect } from '@playwright/test'
import postgres from 'postgres'
import { apiFetch } from './helpers'

export type FieldCommentFixture = { slug: string; entityUid: string; entrySlug: string; siteId?: string; documentId?: string }

export async function cleanupFieldComments(fixture: FieldCommentFixture): Promise<void> {
  const { slug, entityUid, entrySlug, siteId, documentId } = fixture
  if (siteId && documentId) {
    const url = process.env.E2E_DATABASE_URL
    expect(url).toMatch(/^postgres(?:ql)?:\/\/postgres:postgres_password@127\.0\.0\.1:5433\/universal_test$/)
    const db = postgres(url!, { max: 1 })
    try {
      await db`DELETE FROM cms_field_comments WHERE site_id = ${siteId} AND document_id = ${documentId}`
      const rows = await db`SELECT id FROM cms_field_comments WHERE site_id = ${siteId} AND document_id = ${documentId}`
      expect(rows).toHaveLength(0)
    } finally { await db.end() }
    const comments = await apiFetch(`/api/v1/admin/sites/${slug}/documents/${documentId}/comments`)
    expect(comments.status()).toBe(200); expect((await comments.json() as { items: unknown[] }).items).toHaveLength(0)
    const beforeDelete = await apiFetch(`/api/v1/cms/${slug}/${entityUid}?status=all&limit=100`)
    expect(beforeDelete.status()).toBe(200)
    const entry = ((await beforeDelete.json() as { items: { id: string; slug: string }[] }).items).find(item => item.slug === entrySlug)
    if (entry) expect((await apiFetch(`/api/v1/cms/${slug}/${entityUid}/${entry.id}`, { method: 'DELETE' })).status()).toBe(200)
    const docs = await apiFetch(`/api/v1/cms/${slug}/${entityUid}?status=all&limit=100`)
    expect(docs.status()).toBe(200); expect((await docs.json() as { items: unknown[] }).items).toHaveLength(0)
    const media = await apiFetch(`/api/v1/cms/${slug}/media?limit=100`)
    expect(media.status()).toBe(200); expect((await media.json() as { items: unknown[] }).items).toHaveLength(0)
  }
  if (siteId) {
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types/${entityUid}`, { method: 'DELETE' })).status()).toBe(200)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`)).status()).toBe(200)
    const types = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`)
    expect((await types.json() as { items: unknown[] }).items).toHaveLength(0)
    const removed = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
    expect(removed.status()).toBe(200); expect((await apiFetch(`/api/v1/admin/sites/${slug}`)).status()).toBe(404)
  }
}
