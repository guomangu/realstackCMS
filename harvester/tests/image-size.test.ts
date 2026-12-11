import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { imageSize } from '../src/core/image-size.js'
import { gifBuffer, pngBuffer } from './test-image-buffers.js'

describe('image-size', () => {
  it('lit PNG, GIF et JPEG (marqueurs SOF)', () => {
    assert.deepEqual(imageSize(pngBuffer(640, 480)), { width: 640, height: 480 })
    assert.deepEqual(imageSize(gifBuffer(320, 200)), { width: 320, height: 200 })
    const jpeg = Buffer.alloc(64)
    jpeg[0] = 0xff
    jpeg[1] = 0xd8
    jpeg[2] = 0xff
    jpeg[3] = 0xe0
    jpeg.writeUInt16BE(16, 4)
    jpeg[20] = 0xff
    jpeg[21] = 0xc0
    jpeg.writeUInt16BE(17, 22)
    jpeg.writeUInt16BE(1080, 25)
    jpeg.writeUInt16BE(1920, 27)
    assert.deepEqual(imageSize(jpeg), { width: 1920, height: 1080 })
    assert.deepEqual(imageSize(Buffer.alloc(4)), { width: null, height: null })
  })
})
