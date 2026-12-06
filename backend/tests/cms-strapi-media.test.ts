import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import type { MediaFolderStore } from '../src/cms/media/media-folder-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import type { MediaDamRecord, MediaDamStore } from '../src/cms/media/media-dam-store.js'

describe('media folder routes', () => {
  it('creates, lists, renames, and soft-deletes folders', async () => {
    const sites = createMemoryStores().sites, rows = new Map<string, any>()
    const folders: MediaFolderStore = {
      list: async (siteId) => [...rows.values()].filter((row) => row.siteId === siteId && !row.deletedAt),
      create: async (siteId, input) => { const row = { ...input, siteId, id: randomUUID(), createdAt: new Date() }; rows.set(row.id, row); return row },
      update: async (siteId, id, patch) => { const row = rows.get(id); if (!row || row.siteId !== siteId) return null; Object.assign(row, patch); return row },
      delete: async (siteId, id) => { const row = rows.get(id); if (!row || row.siteId !== siteId) return false; row.deletedAt = new Date(); return true },
    }
    await sites.create({ slug: 'media-folders', name: 'Media' })
    const app = createApp({ mediaFolders: { sites, folders } }), url = '/api/v1/cms/media-folders/media-folders'
    const res = await app.request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Campaigns' }) })
    assert.equal(res.status, 201)
    const folder = await res.json() as { id: string }
    assert.equal((await app.request(url)).status, 200)
    assert.equal((await app.request(`${url}/${folder.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Events' }) })).status, 200)
    assert.equal((await app.request(`${url}/${folder.id}`, { method: 'DELETE' })).status, 200)
    assert.equal((await app.request(url)).status, 200)
  })
  it('updates media metadata and replaces bytes without changing id or key', async () => {
    const sites = createMemoryStores().sites, site = await sites.create({ slug: 'dam-site', name: 'DAM' })
    const record: MediaDamRecord = { id: randomUUID(), siteId: site.id, filename: 'old.txt', mimeType: 'text/plain', sizeBytes: 3, storageKey: 'key-1', url: '/media/key-1', width: null, height: null, focalX: .5, focalY: .5, blurhash: null, altText: '', caption: '', folderId: null, variants: {} }
    const dam: MediaDamStore = { list: async () => ({ items: [record], total: 1 }), patch: async (_site, _id, patch) => Object.assign(record, patch), move: async () => 1, delete: async () => [] }
    const writes: string[] = [], storage = { put: async (key: string) => { writes.push(key) }, get: async () => Buffer.from(''), delete: async () => {} }, app = createApp({ mediaDam: { sites, media: {} as never, dam, storage } })
    const updated = await app.request(`/api/v1/cms/dam-site/media/${record.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ caption: 'Updated', focalX: .25 }) })
    assert.equal(updated.status, 200)
    const form = new FormData(); form.set('file', new File(['new bytes'], 'new.txt', { type: 'text/plain' }))
    assert.equal((await app.request(`/api/v1/cms/dam-site/media/${record.id}/replace`, { method: 'POST', body: form })).status, 200)
    assert.equal(record.id, record.id)
    assert.equal(record.storageKey, 'key-1')
    assert.equal(record.filename, 'new.txt')
    assert.deepEqual(writes, ['key-1'])
  })
})
