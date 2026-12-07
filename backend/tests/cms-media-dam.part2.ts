import { assert, describe, it, mkdtemp, rm, tmpdir, path, sharp, ZodError, createApp, ApiError, sha256Hex, signRequestV4, S3CompatibleDriver, LocalDiskDriver, hashParams, readVariant, variantPathFor, writeVariant, MEDIA_PRESETS, resolveTransform, transformBuffer, uploadMedia, MediaRecord, createMemoryStores, createMemoryMediaStore, CREDS, twoTonePng } from './cms-media-dam.support.js'
describe('Chantier 7 — S3CompatibleDriver', () => {
  const cfg = { endpoint: 'https://minio.local:9000/', bucket: 'medias', region: 'us-east-1', ...CREDS }

  it('PUT path-style signé, GET renvoie le buffer, 404 -> STORAGE_NOT_FOUND, DELETE ok', async () => {
    const calls: { url: string; method: string; headers: Record<string, string> }[] = []
    const fetchImpl = (async (url: unknown, init: { method: string; headers: Record<string, string> }) => {
      calls.push({ url: String(url), method: init.method, headers: init.headers })
      if (init.method === 'GET') return new Response(new Uint8Array([1, 2, 3]), { status: 200 })
      return new Response(null, { status: 204 })
    }) as typeof fetch
    const driver = new S3CompatibleDriver(cfg, { fetchImpl, now: () => new Date('2024-01-02T03:04:05Z') })
    await driver.put('k1.png', Buffer.from([9]), 'image/png')
    assert.equal(calls[0].url, 'https://minio.local:9000/medias/k1.png')
    assert.match(calls[0].headers.authorization, /^AWS4-HMAC-SHA256 /)
    assert.equal(calls[0].headers['x-amz-content-sha256'], sha256Hex(Buffer.from([9])))
    assert.deepEqual([...(await driver.get('k1.png'))], [1, 2, 3])
    await driver.delete('k1.png')
    assert.equal(calls.at(-1)?.method, 'DELETE')
    const nf = new S3CompatibleDriver(cfg, { fetchImpl: (async () => new Response('nf', { status: 404 })) as typeof fetch })
    await assert.rejects(() => nf.get('nope'), (e: unknown) => (e as { code: string }).code === 'STORAGE_NOT_FOUND')
  })
})
