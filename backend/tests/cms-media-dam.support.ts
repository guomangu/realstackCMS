import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { ZodError } from 'zod'
import { createApp } from '../src/app.js'
import { ApiError } from '../src/lib/errors.js'
import { sha256Hex, signRequestV4 } from '../src/cms/media/s3-signer.js'
import { S3CompatibleDriver } from '../src/cms/media/storage-s3.js'
import { LocalDiskDriver } from '../src/cms/media/storage-local.js'
import { hashParams, readVariant, variantPathFor, writeVariant } from '../src/cms/media/variant-cache.js'
import { MEDIA_PRESETS, resolveTransform, transformBuffer } from '../src/cms/media/media-transformer.js'
import { uploadMedia } from '../src/cms/media/media-service.js'
import type { MediaRecord } from '../src/cms/media/media-repo.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'

const CREDS = { accessKeyId: 'AKIDEXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY' }

async function twoTonePng(): Promise<Buffer> {
  const red = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#ff0000' } }).png().toBuffer()
  const blue = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#0000ff' } }).png().toBuffer()
  return sharp({ create: { width: 400, height: 200, channels: 3, background: '#000000' } })
    .composite([
      { input: red, left: 0, top: 0 },
      { input: blue, left: 200, top: 0 },
    ])
    .png()
    .toBuffer()
}
export { assert, describe, it, mkdtemp, rm, tmpdir, path, sharp, ZodError, createApp, ApiError, sha256Hex, signRequestV4, S3CompatibleDriver, LocalDiskDriver, hashParams, readVariant, variantPathFor, writeVariant, MEDIA_PRESETS, resolveTransform, transformBuffer, uploadMedia, MediaRecord, createMemoryStores, createMemoryMediaStore, CREDS, twoTonePng }
