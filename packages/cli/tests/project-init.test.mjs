import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { projectInitCommand } from '../src/commands/project.mjs'
import { blueprintApplyCommand } from '../src/commands/blueprint.mjs'
import { tempProject, config, args, blueprint, mockCompiler } from './project-init.support.mjs'

const read = (dir, file) => readFile(join(dir, file), 'utf8')
const json = async (dir, file) => JSON.parse(await read(dir, file))

describe('project init', () => {
  it('compile localement les fichiers et laisse l’application distante explicite', async t => {
    const cwd = await tempProject(t)
    const client = mockCompiler()
    await projectInitCommand({ cwd, client, config, args })
    const dir = join(cwd, 'my-project')
    assert.deepEqual(client.calls, [{
      path: '/api/v1/ai/site-presets/compile',
      body: { preset: 'blog', slug: 'demo', name: 'Demo', dryRun: true },
    }])
    const savedBlueprint = await json(dir, 'realstack.blueprint.json')
    assert.deepEqual(savedBlueprint.site, { ...blueprint.site, navigation: [{ label: 'Accueil', path: '/' }] })
    assert.deepEqual(savedBlueprint.pages.filter(page => page.path !== '/'), blueprint.pages)
    const home = savedBlueprint.pages.find(page => page.path === '/')
    assert.ok(home?.tree?.length)
    assert.match(JSON.stringify(home.tree), /\/articles/)
    const saved = await json(dir, 'realstack.config.json')
    assert.equal(saved.baseUrl, config.baseUrl)
    assert.equal(saved.siteSlug, 'demo')
    assert.ok(!JSON.stringify(saved).includes(config.token))
    const instructions = await read(dir, 'AGENTS.md')
    assert.match(instructions, /blueprint apply --dry-run/)
    assert.match(instructions, /\/studio/)
    assert.ok(!instructions.includes(config.token))
    assert.match(await read(dir, '.gitignore'), /\.env/)
    const calls = []
    const remote = { post: async (path, body) => { calls.push({ path, body }); return {} } }
    await blueprintApplyCommand({ cwd: dir, client: remote, config: saved, dryRun: true })
    assert.equal(calls[0].path, '/api/v1/ai/blueprint')
    assert.equal(calls[0].body.dryRun, true)
    assert.deepEqual(calls[0].body.blueprint, savedBlueprint)
  })

  it('refuse les paramètres invalides avant tout appel et toute écriture', async t => {
    const cwd = await tempProject(t)
    const client = mockCompiler()
    for (const invalid of [
      ['p', '--slug', '../escape', '--preset', 'blog'],
      ['p', '--slug', 'demo', '--preset', 'unknown'],
      ['p', '--slug', 'demo'],
      ['p', '--slug', 'demo', '--preset', 'blog', '--api-url', 'https://user:pass@cms.example.com'],
    ]) {
      await assert.rejects(projectInitCommand({ cwd, client, config, args: invalid }))
    }
    assert.equal(client.calls.length, 0)
    assert.deepEqual(await readdir(cwd), [])
  })
})
