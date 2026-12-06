import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportCommand, importCommand, transferCommand } from '../src/commands/transfer.mjs'
import { typesGenerateCommand } from '../src/commands/types.mjs'
import { auditCommand } from '../src/commands/audit.mjs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const response = (data) => ({ ok: true, json: async () => data })
test('export writes portable bundle and import posts selected strategy', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rs-cli-'))
  try {
    const calls = []
    const client = { post: async (...args) => { calls.push(args); return { data: [] } } }
    await exportCommand({ client, site: 'x', out: join(dir, 'bundle.json') })
    assert.deepEqual(JSON.parse(await readFile(join(dir, 'bundle.json'), 'utf8')), { data: [] })
    await importCommand({ client, site: 'x', file: join(dir, 'bundle.json'), strategy: 'restore' })
    assert.equal(calls[1][1].strategy, 'restore')
  } finally { await rm(dir, { recursive: true, force: true }) }
})
test('transfer streams source bundle to destination with injected fetch', async () => {
  const calls = []
  const result = await transferCommand({ from: 'https://a', fromSite: 'a', fromToken: '1', to: 'https://b', toSite: 'b', toToken: '2', fetchImpl: async (...args) => { calls.push(args); return response({ data: 1 }) } })
  assert.equal(calls.length, 2)
  assert.deepEqual(result, { data: 1 })
})
test('types and audit commands use injected client', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rs-cli-'))
  try {
    const client = { get: async (url) => url.includes('/sdk/') ? { types: 'export interface X {}' } : [{ action: 'create' }] }
    const file = join(dir, 'types.d.ts')
    await typesGenerateCommand({ client, site: 'x', out: file })
    assert.match(await readFile(file, 'utf8'), /interface X/)
    assert.match(await auditCommand({ client, site: 'x', format: 'csv' }), /create/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('directory export writes schemas, entity JSONL and metadata', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rs-cli-dir-'))
  try {
    const client = { post: async () => ({ schemas: [{ uid: 'x' }], entities: { article: [{ id: 1 }] }, taxonomies: [{ id: 't' }], patterns: [{ id: 'p' }], regions: [{ id: 'r' }], version: 1 }) }
    await exportCommand({ client, site: 'x', out: dir, format: 'dir' })
    assert.deepEqual(JSON.parse(await readFile(join(dir, 'schemas.json'), 'utf8')), [{ uid: 'x' }])
    assert.match(await readFile(join(dir, 'entities', 'article.jsonl'), 'utf8'), /"id":1/)
    assert.deepEqual(JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8')), { version: 1 })
    let imported
    await importCommand({ client: { post: async (_url, body) => { imported = body.bundle; return {} } }, site: 'x', file: dir, format: 'dir' })
    assert.deepEqual(imported.schemas, [{ uid: 'x' }])
    assert.deepEqual(imported.entities.article, [{ id: 1 }])
    assert.deepEqual(imported.taxonomies, [{ id: 't' }])
    assert.deepEqual(imported.patterns, [{ id: 'p' }])
    assert.deepEqual(imported.regions, [{ id: 'r' }])
  } finally { await rm(dir, { recursive: true, force: true }) }
})
