import assert from 'node:assert/strict'
import { lstat, mkdir, readFile, readlink, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { deleteMediaVariants } from '../src/cms/media/variant-cache.js'
import {
  fileExists, hashA, hashB, otherKey, seedVariant, targetKey, variantPath, withMediaDir,
} from './media-variant-invalidation.support.js'

describe('deleteMediaVariants', () => {
  it('removes exact target variants across formats and hashes only', async () => {
    await withMediaDir(async (dir) => {
      const targets = ['webp', 'avif', 'jpeg', 'jpg', 'png'].map((ext, index) =>
        variantPath(dir, targetKey, index % 2 ? hashB : hashA, ext))
      const other = variantPath(dir, otherKey, hashA, 'webp')
      const malformed = variantPath(dir, targetKey, 'short', 'webp')
      const wrongFormat = variantPath(dir, targetKey, hashA, 'gif')
      await Promise.all([...targets, other, malformed, wrongFormat].map(seedVariant))

      await deleteMediaVariants(targetKey)

      for (const file of targets) assert.equal(await fileExists(file), false)
      assert.equal(await fileExists(other), true)
      assert.equal(await fileExists(malformed), true)
      assert.equal(await fileExists(wrongFormat), true)
      await deleteMediaVariants(targetKey)
      assert.equal(await fileExists(other), true)
    })
  })

  it('ignores directories and symlinks with otherwise matching names', async () => {
    await withMediaDir(async (dir) => {
      const directory = variantPath(dir, targetKey, hashA, 'webp')
      const link = variantPath(dir, targetKey, hashB, 'jpg')
      const target = variantPath(dir, otherKey, hashA, 'png')
      await mkdir(directory, { recursive: true })
      await seedVariant(target)
      await symlink(target, link)

      await deleteMediaVariants(targetKey)

      assert.equal((await lstat(directory)).isDirectory(), true)
      assert.equal(await readlink(link), target)
      assert.equal(await fileExists(target), true)
    })
  })

  it('is idempotent when the variants directory is missing', async () => {
    await withMediaDir(async (dir) => {
      await rm(dir, { recursive: true, force: true })
      await deleteMediaVariants(targetKey)
      assert.equal(await fileExists(path.join(dir, 'variants')), false)
    })
  })

  it('ignores unsafe and traversal storage keys without touching files', async () => {
    await withMediaDir(async (dir) => {
      const cached = variantPath(dir, targetKey, hashA, 'webp')
      const outside = path.join(tmpdir(), `outside-${path.basename(dir)}`)
      await seedVariant(cached)
      await writeFile(outside, 'untouched')
      try {
        await deleteMediaVariants('not-a-uuid.png')
        await deleteMediaVariants(`../${path.basename(dir)}/${path.basename(outside)}`)
        await deleteMediaVariants('../../etc/passwd')
        assert.equal(await fileExists(cached), true)
        assert.equal(await readFile(outside, 'utf8'), 'untouched')
      } finally {
        await rm(outside, { force: true })
      }
    })
  })
})
