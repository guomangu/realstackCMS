import { assert, describe, it, mkdtemp, rm, tmpdir, path, sharp, ZodError, createApp, ApiError, sha256Hex, signRequestV4, S3CompatibleDriver, LocalDiskDriver, hashParams, readVariant, variantPathFor, writeVariant, MEDIA_PRESETS, resolveTransform, transformBuffer, uploadMedia, MediaRecord, createMemoryStores, createMemoryMediaStore, CREDS, twoTonePng } from './cms-media-dam.support.js'
describe('Chantier 7 — routes transform + focal', () => {
  it('GET transform (miss puis hit cache, immutable) + PATCH focal 0..1', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'dam-'))
    process.env.CMS_MEDIA_DIR = dir
    try {
      const stores = createMemoryStores()
      const site = await stores.sites.create({ slug: 'demo', name: 'Démo' })
      const media = createMemoryMediaStore()
      let transforms = 0
      const countingSharp = (input: Buffer) => {
        transforms += 1
        return sharp(input)
      }
      const storage = new LocalDiskDriver()
      const app = createApp({ media: { sites: stores.sites, media, storage, sharpImpl: countingSharp } })
      const png = await twoTonePng()
      const record = await uploadMedia({ media, storage }, { siteId: site.id, filename: 'p.png', mimeType: 'image/png', buffer: png })

      const t1 = await app.request(`/api/v1/cms/demo/media/${record.id}/transform?preset=thumb`)
      assert.equal(t1.status, 200)
      assert.match(t1.headers.get('content-type') ?? '', /image\/webp/)
      assert.equal(t1.headers.get('cache-control'), 'public, max-age=31536000, immutable')
      assert.equal(t1.headers.get('x-cache'), 'miss')
      assert.equal(t1.headers.get('x-variant'), '160x160')

      const t2 = await app.request(`/api/v1/cms/demo/media/${record.id}/transform?preset=thumb`)
      assert.equal(t2.status, 200)
      assert.equal(t2.headers.get('x-cache'), 'hit')
      assert.equal(transforms, 1)

      const t3 = await app.request(`/api/v1/cms/demo/media/${record.id}/transform?w=50&h=50&format=png&q=60`)
      assert.equal(t3.status, 200)
      assert.match(t3.headers.get('content-type') ?? '', /image\/png/)

      const bad = await app.request(`/api/v1/cms/demo/media/${record.id}/transform?w=99999`)
      assert.equal(bad.status, 400)
      const noDim = await app.request(`/api/v1/cms/demo/media/${record.id}/transform?fit=cover`)
      assert.equal(noDim.status, 400)
      const missing = await app.request('/api/v1/cms/demo/media/media-999/transform?preset=thumb')
      assert.equal(missing.status, 404)

      const foc = await app.request(`/api/v1/cms/demo/media/${record.id}/focal`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ focalX: 0.25, focalY: 1 }),
      })
      assert.equal(foc.status, 200)
      assert.equal(((await foc.json()) as MediaRecord).focalX, 0.25)
      const badFoc = await app.request(`/api/v1/cms/demo/media/${record.id}/focal`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ focalX: 1.5, focalY: 0 }),
      })
      assert.equal(badFoc.status, 400)
    } finally {
      delete process.env.CMS_MEDIA_DIR
      await rm(dir, { recursive: true, force: true })
    }
  })
})
