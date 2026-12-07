import { assert, describe, it, mkdtemp, rm, tmpdir, path, sharp, ZodError, createApp, ApiError, sha256Hex, signRequestV4, S3CompatibleDriver, LocalDiskDriver, hashParams, readVariant, variantPathFor, writeVariant, MEDIA_PRESETS, resolveTransform, transformBuffer, uploadMedia, MediaRecord, createMemoryStores, createMemoryMediaStore, CREDS, twoTonePng } from './cms-media-dam.support.js'
describe('Chantier 7 — signature SigV4', () => {
  it('déterministe, format AWS4-HMAC-SHA256, sensible au payload', () => {
    const url = new URL('https://s3.example.com/bucket/some/key.png')
    const date = new Date('2024-01-02T03:04:05Z')
    const payloadHash = sha256Hex(Buffer.from('hello'))
    const input = { method: 'PUT', url, headers: { 'content-type': 'image/png' }, payloadHash, region: 'us-east-1', date }
    const h1 = signRequestV4(input, CREDS)
    const h2 = signRequestV4(input, CREDS)
    assert.deepEqual(h1, h2)
    assert.equal(h1['x-amz-date'], '20240102T030405Z')
    assert.equal(h1['x-amz-content-sha256'], payloadHash)
    assert.match(
      h1.authorization,
      /^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/20240102\/us-east-1\/s3\/aws4_request, SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/
    )
    const h3 = signRequestV4({ ...input, payloadHash: sha256Hex(Buffer.from('other')) }, CREDS)
    assert.notEqual(h1.authorization, h3.authorization)
  })
})
