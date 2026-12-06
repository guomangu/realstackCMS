import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initCommand, BLUEPRINT_FILE, CONFIG_FILE } from '../src/commands/init.mjs'
import { blueprintApplyCommand, blueprintDiffCommand } from '../src/commands/blueprint.mjs'
import { sdkGenerateCommand } from '../src/commands/sdk.mjs'
import { mcpConfigureCommand, MCP_FILE } from '../src/commands/mcp.mjs'
import { readJsonFile } from '../src/fs-util.mjs'
async function tmp() {
  return mkdtemp(join(tmpdir(), 'realstack-cli-'))
}
describe('blueprint diff/apply', () => {
  it('diff local vs export distant via client injecté', async () => {
    const cwd = await tmp()
    await initCommand({ cwd })
    const remote = { site: { slug: 'mon-site' }, entityTypes: [{ uid: 'autre', displayName: 'Autre', singularName: 'autre', pluralName: 'autres', fields: [] }], components: [], cardTemplates: [], views: [], pages: [] }
    const client = { get: async (path) => { assert.equal(path, '/api/v1/ai/export/mon-site'); return remote } }
    const config = { siteSlug: 'mon-site' }
    const diff = await blueprintDiffCommand({ cwd, client, config })
    assert.equal(diff.summary.create, 2, 'article + page accueil local = create')
    assert.equal(diff.summary.delete, 1, 'autre distant = delete destructif')
    await rm(cwd, { recursive: true, force: true })
  })

  it('apply envoie le blueprint local en dryRun si demandé', async () => {
    const cwd = await tmp()
    await initCommand({ cwd })
    let posted = null
    const client = { post: async (path, body) => { posted = { path, body }; return { applied: false } } }
    await blueprintApplyCommand({ cwd, client, config: {}, dryRun: true })
    assert.equal(posted.path, '/api/v1/ai/blueprint')
    assert.equal(posted.body.dryRun, true)
    assert.equal(posted.body.strategy, 'upsert')
    assert.equal(posted.body.blueprint.site.slug, 'mon-site')
    assert.match(posted.body.idempotencyKey, /^cli-/)
    await rm(cwd, { recursive: true, force: true })
  })
})

describe('sdk generate + mcp configure', () => {
  it('sdk generate écrit openapi.json + client.mjs + README', async () => {
    const cwd = await tmp()
    const client = { get: async (path) => { assert.equal(path, '/api/v1/openapi.json'); return { openapi: '3.1.0', paths: { '/a': {}, '/b': {} } } } }
    const r = await sdkGenerateCommand({ cwd, client, outDir: 'gen' })
    assert.equal(r.paths, 2)
    const spec = await readJsonFile(join(cwd, 'gen', 'openapi.json'))
    assert.equal(spec.openapi, '3.1.0')
    const clientSrc = await readFile(join(cwd, 'gen', 'client.mjs'), 'utf8')
    assert.match(clientSrc, /createClient/)
    await rm(cwd, { recursive: true, force: true })
  })

  it('mcp configure écrit .mcp.json avec l’URL /api/v1/mcp', async () => {
    const cwd = await tmp()
    const r = await mcpConfigureCommand({ cwd, baseUrl: 'https://api.example.com/' })
    assert.equal(r.url, 'https://api.example.com/api/v1/mcp')
    const written = await readJsonFile(join(cwd, MCP_FILE))
    assert.equal(written.mcpServers.realstack.url, 'https://api.example.com/api/v1/mcp')
    await rm(cwd, { recursive: true, force: true })
  })
})
