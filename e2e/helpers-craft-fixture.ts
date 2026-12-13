import { expect } from '@playwright/test'
import { apiFetch } from './helpers'

export type CraftFieldFixture = {
  name: string
  label: string
  fieldType: string
  relationConfig?: { targetEntityUid: string; cardinality: 'manyToOne' | 'manyToMany' }
}
export type CraftDocumentFixture = { id: string; slug: string }

export async function withCraftSite(slug: string, name: string, run: () => Promise<void>): Promise<void> {
  const created = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name, defaultLocale: 'fr', locales: ['fr'] }) })
  expect(created.status()).toBe(201)
  try { await run() } finally {
    const listed = await apiFetch(`/api/v1/admin/sites/${slug}/craft/reusable-fields`)
    expect(listed.status()).toBe(200)
    const { items } = await listed.json() as { items: { id: string }[] }
    for (const field of items) expect((await apiFetch(`/api/v1/admin/sites/${slug}/craft/reusable-fields/${field.id}`, { method: 'DELETE' })).status()).toBe(200)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })).status()).toBe(200)
  }
}

export async function createCraftEntity(slug: string, uid: string, displayName: string, singularName: string, pluralName: string, fields: CraftFieldFixture[]): Promise<void> {
  const response = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, {
    method: 'POST', body: JSON.stringify({ uid, displayName, singularName, pluralName, fields }),
  })
  expect(response.status()).toBe(201)
}

export async function createCraftDocument(slug: string, entityUid: string, docSlug: string, data: Record<string, unknown>): Promise<CraftDocumentFixture> {
  const response = await apiFetch(`/api/v1/cms/${slug}/${entityUid}`, {
    method: 'POST', body: JSON.stringify({ data, slug: docSlug, status: 'draft', locale: 'fr' }),
  })
  expect(response.status()).toBe(201)
  const document = await response.json() as CraftDocumentFixture
  expect(typeof document.id).toBe('string')
  return document
}

export async function deleteCraftMedia(slug: string, mediaId: string): Promise<void> {
  expect((await apiFetch(`/api/v1/cms/${slug}/media/${mediaId}`, { method: 'DELETE' })).status()).toBe(200)
}
