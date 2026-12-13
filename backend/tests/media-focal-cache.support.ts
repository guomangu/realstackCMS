import sharp from 'sharp'
import type { Sharp } from 'sharp'
import { createApp } from '../src/app.js'
import { ApiError } from '../src/lib/errors.js'
import { resolveTransform } from '../src/cms/media/media-transformer.js'
import { hashParams, variantPathFor } from '../src/cms/media/variant-cache.js'
import type { StorageDriver } from '../src/cms/media/storage-driver.js'
import { InMemoryCraftStore } from '../src/cms/admin/craft-stores.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'
import { twoTonePng } from './cms-media-dam.support.js'

export async function createFocalFixture() {
  const stores = createMemoryStores()
  const site = await stores.sites.create({ slug: 'focal-site', name: 'Focal site' })
  const media = createMemoryMediaStore()
  const image = await twoTonePng()
  const create = (filename: string, storageKey: string) => media.create({
    siteId: site.id, filename, mimeType: 'image/png', sizeBytes: image.length,
    storageKey, url: `/api/v1/media/${storageKey}`, altText: filename,
  })
  const target = await create('target.png', '33333333-3333-4333-8333-333333333333.png')
  const sibling = await create('sibling.png', '44444444-4444-4444-8444-444444444444.png')
  const calls = { storageGet: 0, imageTransform: 0, focalUpdates: 0 }
  const authScopes: string[] = []
  let failUpdate = false
  const updateFocal = media.updateFocal
  media.updateFocal = async (id, x, y) => {
    calls.focalUpdates += 1
    if (failUpdate) throw new ApiError(500, 'MEDIA_UPDATE_FAILED', 'Synthetic update failure.')
    return updateFocal(id, x, y)
  }
  const storage: StorageDriver = {
    get: async () => { calls.storageGet += 1; return image },
    put: async () => undefined, delete: async () => undefined,
  }
  const authorizer = {
    authorize: async (_context: unknown, scope: string) => {
      authScopes.push(scope)
      return { type: 'user' as const, id: 'focal-test', scopes: ['*'] }
    },
  }
  const sharpImpl = (input: Buffer): Sharp => {
    calls.imageTransform += 1
    return sharp(input)
  }
  const app = createApp({
    media: { sites: stores.sites, media, storage, sharpImpl },
    cms: { sites: stores.sites, media } as never,
    craft: new InMemoryCraftStore(),
    authorizer,
  })
  const params = resolveTransform({ w: 100, h: 100, format: 'png' })
  const cachePath = (storageKey: string) =>
    variantPathFor(storageKey, hashParams(params), '.png')
  return {
    app, site, target, sibling, calls, authScopes, cachePath,
    failUpdateFocal: (fail: boolean) => { failUpdate = fail },
  }
}

export const transformUrl = (slug: string, id: string) =>
  `/api/v1/cms/${slug}/media/${id}/transform?w=100&h=100&format=png`
export const cmsFocalUrl = (slug: string, id: string) =>
  `/api/v1/cms/${slug}/media/${id}/focal`
export const craftFocalUrl = (slug: string, id: string) =>
  `/api/v1/admin/sites/${slug}/craft/media/${id}`
