import { assert, describe, it, mkdtemp, rm, tmpdir, path, sharp, ZodError, createApp, ApiError, sha256Hex, signRequestV4, S3CompatibleDriver, LocalDiskDriver, hashParams, readVariant, variantPathFor, writeVariant, MEDIA_PRESETS, resolveTransform, transformBuffer, uploadMedia, MediaRecord, createMemoryStores, createMemoryMediaStore, CREDS, twoTonePng } from './cms-media-dam.support.js'
describe('Chantier 7 — liste médias (DAM)', () => {
  it('GET /api/v1/cms/:site/media renvoie les médias du site', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dam-list-'))
    process.env.CMS_MEDIA_DIR = dir
    try {
      const stores = createMemoryStores()
      const site = await stores.sites.create({ slug: 'demo', name: 'D' })
      const media = createMemoryMediaStore()
      const storage = new LocalDiskDriver()
      const app = createApp({ media: { sites: stores.sites, media, storage } })
      const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#000000' } }).png().toBuffer()
      await uploadMedia({ media, storage }, { siteId: site.id, filename: 'a.png', mimeType: 'image/png', buffer: png })
      await uploadMedia({ media, storage }, { siteId: site.id, filename: 'b.png', mimeType: 'image/png', buffer: png })
      const res = await app.request('/api/v1/cms/demo/media?limit=10')
      assert.equal(res.status, 200)
      const body = (await res.json()) as { items: { filename: string }[] }
      assert.equal(body.items.length, 2)
      assert.ok(body.items.some((m) => m.filename === 'a.png'))
    } finally {
      delete process.env.CMS_MEDIA_DIR
      await rm(dir, { recursive: true, force: true })
    }
  })
})
