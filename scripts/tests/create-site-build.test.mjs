import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSiteBuild } from '../create-site-build.mjs'

test('crée une configuration publique et refuse de remplacer un fichier', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'site-build-test-'))
  const file = join(dir, 'site-build.json')
  const args = ['--slug', 'mon-site', '--name', 'Mon site', '--api-origin', 'https://api.example.com',
    '--ios-id', 'com.example.monsite', '--android-id', 'com.example.monsite', '--out', file]
  try {
    assert.equal(await createSiteBuild(args), file)
    const original = await readFile(file, 'utf8')
    assert.equal(JSON.parse(original).siteSlug, 'mon-site')
    await assert.rejects(createSiteBuild(args), { code: 'EEXIST' })
    assert.equal(await readFile(file, 'utf8'), original)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
