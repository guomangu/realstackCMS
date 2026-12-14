import { expect } from '@playwright/test'
import { apiFetch } from './helpers'

export type CraftFieldFixture = {
  name: string
  label: string
  fieldType: string
  relationConfig?: { targetEntityUid: string; cardinality: 'manyToOne' | 'manyToMany' }
}
export type CraftDocumentFixture = { id: string; slug: string }

async function deleteCraftDocuments(slug: string, failures: string[]): Promise<string[]> {
  const response = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`)
  if (response.status() !== 200) { failures.push('entity list'); return [] }
  const entities = (await response.json() as { items: { uid: string }[] }).items
  for (const entity of entities) {
    const path = `/api/v1/cms/${slug}/${encodeURIComponent(entity.uid)}`
    const documents = await apiFetch(`${path}?status=all&limit=100000`)
    if (documents.status() !== 200) { failures.push('document list'); continue }
    const items = (await documents.json() as { items: { id: string }[] }).items
    for (const document of items) {
      try {
        const deleted = await apiFetch(`${path}/${encodeURIComponent(document.id)}`, { method: 'DELETE' })
        if (deleted.status() !== 200) failures.push('document delete')
      } catch { failures.push('document delete') }
    }
  }
  return entities.map(entity => entity.uid)
}

export async function cleanupCraftSite(slug: string): Promise<void> {
  const cleanupFailures: string[] = []
  let entityUids: string[] = []
  try { entityUids = await deleteCraftDocuments(slug, cleanupFailures) } catch { cleanupFailures.push('document cleanup') }
  try {
    const response = await apiFetch(`/api/v1/cms/${slug}/media?limit=100`)
    if (response.status() !== 200) cleanupFailures.push('media list')
    else for (const item of (await response.json() as { items: { id: string }[] }).items) {
      try { await deleteCraftMedia(slug, item.id) } catch { cleanupFailures.push('media delete') }
    }
  } catch { cleanupFailures.push('media list') }
  try {
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/craft/reusable-fields`)
    if (response.status() !== 200) cleanupFailures.push('reusable list')
    else for (const field of (await response.json() as { items: { id: string }[] }).items) {
      const deleted = await apiFetch(`/api/v1/admin/sites/${slug}/craft/reusable-fields/${field.id}`, { method: 'DELETE' })
      if (deleted.status() !== 200) cleanupFailures.push('reusable delete')
    }
  } catch { cleanupFailures.push('reusable list') }
  for (const uid of entityUids) {
    const deleted = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types/${encodeURIComponent(uid)}`, { method: 'DELETE' })
    if (deleted.status() !== 200) cleanupFailures.push('entity delete')
  }
  const site = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
  if (site.status() !== 200 && site.status() !== 404) cleanupFailures.push('site delete')
  expect(cleanupFailures).toEqual([])
}

export async function withCraftSite(slug: string, name: string, run: () => Promise<void>): Promise<void> {
  const created = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name, defaultLocale: 'fr', locales: ['fr'] }) })
  expect(created.status()).toBe(201)
  try { await run() } finally { await cleanupCraftSite(slug) }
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
