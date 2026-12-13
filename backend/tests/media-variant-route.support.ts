import type { SiteStore } from '../src/cms/admin/site-store.js'
import type { MediaDamRecord, MediaDamStore } from '../src/cms/media/media-dam-store.js'
import type { MediaRecord, MediaStore } from '../src/cms/media/media-repo.js'
import type { StorageDriver } from '../src/cms/media/storage-driver.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { targetKey } from './media-variant-invalidation.support.js'

export function makeRecord(): MediaDamRecord {
  return {
    id: 'media-1', siteId: 'site-1', filename: 'original.png', mimeType: 'image/png',
    sizeBytes: 8, storageKey: targetKey, url: `/api/v1/media/${targetKey}`,
    width: 10, height: 10, focalX: 0.5, focalY: 0.5, blurhash: null,
    altText: 'Alt', variants: {}, folderId: null, caption: 'Caption',
  }
}

export function makeDamStore(
  record: MediaDamRecord,
  events: string[],
  onPatch?: () => Promise<void>,
): MediaDamStore {
  return {
    list: async () => ({ items: [record], total: 1 }),
    patch: async (_siteId, _id, patch) => {
      events.push('patch')
      await onPatch?.()
      return { ...record, ...patch }
    },
    move: async () => 0,
    delete: async () => { events.push('softDelete'); return [record] },
  }
}

export function makeMediaStore(record: MediaRecord, events: string[]): MediaStore {
  return {
    create: async () => record, findById: async () => record,
    findByStorageKey: async () => record, listBySite: async () => [record],
    softDelete: async () => { events.push('softDelete') },
    updateProcessed: async () => undefined, updateFocal: async () => record,
  }
}

export async function makeSites(): Promise<SiteStore> {
  const stores = createMemoryStores()
  await stores.sites.create({ slug: 'media-test', name: 'Media test' })
  return {
    ...stores.sites,
    findBySlug: async (slug) => {
      const site = await stores.sites.findBySlug(slug)
      return site ? { ...site, id: 'site-1' } : null
    },
  }
}

export function makeStorage(events: string[], failDelete = false, failPut = false): StorageDriver {
  return {
    put: async () => {
      events.push('put')
      if (failPut) throw new Error('storage put failed')
    },
    get: async () => Buffer.alloc(0),
    delete: async (key) => {
      events.push(`storage.delete:${key}`)
      if (failDelete) throw new Error('storage delete failed')
    },
  }
}

export function makeStorageForKey(events: string[], failedKey: string): StorageDriver {
  return {
    put: async () => undefined, get: async () => Buffer.alloc(0),
    delete: async (key) => {
      events.push(`storage.delete:${key}`)
      if (key === failedKey) throw new Error('storage delete failed')
    },
  }
}
