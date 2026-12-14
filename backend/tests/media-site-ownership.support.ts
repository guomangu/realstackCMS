import sharp from 'sharp'
import type { Sharp } from 'sharp'
import { createFocalTransformRouter } from '../src/cms/media/focal-transform-routes.js'
import type { StorageDriver } from '../src/cms/media/storage-driver.js'
import type { Authorizer } from '../src/cms/auth/authorizer.js'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'

export async function createSiteMediaFixture() {
  const stores = createMemoryStores()
  const siteA = await stores.sites.create({ slug: 'site-a', name: 'Site A' })
  const siteB = await stores.sites.create({ slug: 'site-b', name: 'Site B' })
  const media = createMemoryMediaStore()
  const record = await media.create({
    siteId: siteA.id, filename: 'photo.png', mimeType: 'image/png', sizeBytes: 8,
    storageKey: '33333333-3333-4333-8333-333333333333.png',
    url: '/api/v1/media/33333333-3333-4333-8333-333333333333.png', altText: 'Photo',
  })
  const calls = { storageGet: 0, imageTransform: 0, updateFocal: 0 }
  const authorizerScopes: string[] = []
  const png = await sharp({
    create: { width: 8, height: 8, channels: 3, background: '#3377bb' },
  }).png().toBuffer()
  const storage: StorageDriver = {
    get: async () => { calls.storageGet += 1; return png },
    put: async () => undefined,
    delete: async () => undefined,
  }
  const originalUpdateFocal = media.updateFocal
  media.updateFocal = async (id, x, y) => {
    calls.updateFocal += 1
    return originalUpdateFocal(id, x, y)
  }
  const authorizer: Authorizer = {
    authorize: async (_context, scope) => {
      authorizerScopes.push(scope)
      return { type: 'user', id: 'media-owner-test', scopes: ['*'] }
    },
  }
  const sharpImpl = (input: Buffer): Sharp => {
    calls.imageTransform += 1
    return sharp(input)
  }
  const app = createApp({
    media: { sites: stores.sites, media, storage, sharpImpl },
    authorizer,
  })
  app.route('/', createFocalTransformRouter({ sites: stores.sites, media }))
  return { app, siteA, siteB, record, calls, authorizerScopes, media }
}

export async function errorStatusCode(response: Response) {
  const body = await response.json() as { error: { code: string } }
  return { status: response.status, code: body.error.code }
}
