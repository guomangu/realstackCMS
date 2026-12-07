import { assert, describe, it, mkdtemp, rm, tmpdir, path, sharp, ZodError, createApp, ApiError, sha256Hex, signRequestV4, S3CompatibleDriver, LocalDiskDriver, hashParams, readVariant, variantPathFor, writeVariant, MEDIA_PRESETS, resolveTransform, transformBuffer, uploadMedia, MediaRecord, createMemoryStores, createMemoryMediaStore, CREDS, twoTonePng } from './cms-media-dam.support.js'
describe('Chantier 7 — transformateur sharp + presets', () => {
  it('resolveTransform fusionne preset et query, valide presets et dimensions', () => {
    const t = resolveTransform({ preset: 'thumb' })
    assert.equal(t.w, MEDIA_PRESETS.thumb.w)
    assert.equal(t.fit, 'cover')
    assert.equal(t.format, 'webp')
    const t2 = resolveTransform({ preset: 'thumb', w: '80', format: 'png' })
    assert.equal(t2.w, 80)
    assert.equal(t2.h, 160)
    assert.equal(t2.format, 'png')
    assert.throws(() => resolveTransform({ preset: 'nope' }), (e: unknown) => e instanceof ApiError && e.code === 'PRESET_UNKNOWN')
    assert.throws(() => resolveTransform({ fit: 'cover' }), (e: unknown) => e instanceof ApiError && e.code === 'DIMENSION_REQUIRED')
    assert.throws(() => resolveTransform({ w: '99999' }), (e: unknown) => e instanceof ZodError)
  })

  it('transformBuffer recadre selon le point focal (cover) et convertit le format', async () => {
    const src = await twoTonePng()
    const params = { w: 100, h: 100, fit: 'cover', format: 'webp', q: 80, blur: 0 } as const
    const left = await transformBuffer(src, params, { x: 0, y: 0.5 })
    const right = await transformBuffer(src, params, { x: 1, y: 0.5 })
    assert.equal(left.width, 100)
    assert.equal(left.height, 100)
    assert.equal(left.mimeType, 'image/webp')
    assert.notDeepEqual(left.buffer, right.buffer)
    const contain = await transformBuffer(src, { w: 50, h: 200, fit: 'contain', format: 'png', q: 80, blur: 0 }, { x: 0.5, y: 0.5 })
    assert.equal(contain.width, 50)
    assert.equal(contain.height, 25)
    assert.equal(contain.mimeType, 'image/png')
  })

  it('variantes mises en cache disque sous CMS_MEDIA_DIR/variants', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'variants-'))
    process.env.CMS_MEDIA_DIR = dir
    try {
      const p1 = { w: 100, h: 100, fit: 'cover', format: 'webp', q: 80, blur: 0 } as const
      assert.equal(hashParams(p1), hashParams({ ...p1 }))
      const file = variantPathFor('abc.png', hashParams(p1), '.webp')
      assert.ok(file.startsWith(path.join(dir, 'variants')))
      assert.equal(await readVariant(file), null)
      await writeVariant(file, Buffer.from([7]))
      assert.deepEqual([...((await readVariant(file)) as Buffer)], [7])
    } finally {
      delete process.env.CMS_MEDIA_DIR
      await rm(dir, { recursive: true, force: true })
    }
  })
})
