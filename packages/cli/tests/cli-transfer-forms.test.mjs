import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportCommand, importCommand } from '../src/commands/transfer.mjs'

test('bundle JSON and directory export/import preserve forms and siteVariables', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rs-forms-bundle-'))
  try {
    const bundle = { schemas: [], entities: {}, forms: [{ uid: 'contact', fields: [] }], siteVariables: { brand: 'violet' } }
    const jsonFile = join(dir, 'bundle.json')
    const jsonClient = { post: async (_path, body) => body?.bundle ?? bundle }
    await exportCommand({ client: jsonClient, site: 'docs', out: jsonFile })
    assert.deepEqual(JSON.parse(await readFile(jsonFile, 'utf8')), bundle)
    let imported
    await importCommand({ client: { post: async (_path, body) => { imported = body.bundle; return {} } }, site: 'docs', file: jsonFile })
    assert.deepEqual(imported.forms, bundle.forms)
    assert.deepEqual(imported.siteVariables, bundle.siteVariables)
    const folder = join(dir, 'bundle-dir')
    await exportCommand({ client: { post: async () => bundle }, site: 'docs', out: folder, format: 'dir' })
    await importCommand({ client: { post: async (_path, body) => { imported = body.bundle; return {} } }, site: 'docs', file: folder, format: 'dir' })
    assert.deepEqual(imported.forms, bundle.forms)
    assert.deepEqual(imported.siteVariables, bundle.siteVariables)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
