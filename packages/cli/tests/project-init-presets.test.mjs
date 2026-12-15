import assert from 'node:assert/strict'
import { it } from 'node:test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectInitCommand } from '../src/commands/project.mjs'
import { tempProject, config, mockCompiler } from './project-init.support.mjs'

it('accepte les six presets et enregistre l’URL sans identifiants', async t => {
  const cwd = await tempProject(t)
  for (const preset of ['blog', 'ecommerce', 'saas', 'community', 'portfolio', 'directory']) {
    const client = mockCompiler()
    await projectInitCommand({
      cwd, client, config,
      args: [preset, '--slug', 'demo', '--preset', preset, '--api-url', 'https://other.example.com'],
    })
    assert.equal(client.calls.length, 1)
    assert.equal(client.calls[0].body.preset, preset)
    assert.equal(client.calls[0].body.dryRun, true)
    const saved = JSON.parse(await readFile(join(cwd, preset, 'realstack.config.json'), 'utf8'))
    assert.equal(saved.baseUrl, 'https://other.example.com')
    assert.ok(!JSON.stringify(saved).includes(config.token))
  }
})

it('préserve une page d’accueil déjà fournie par le compilateur', async t => {
  const cwd = await tempProject(t)
  const home = { slug: 'home', path: '/', title: 'Accueil existant', tree: [{ type: 'ui.heading_text' }] }
  const client = { post: async () => ({ compiled: true, request: {
    blueprint: { site: { slug: 'demo', defaultLocale: 'fr' }, entityTypes: [], pages: [home] },
  } }) }
  await projectInitCommand({ cwd, client, config, args: ['existing', '--slug', 'demo', '--preset', 'blog'] })
  const saved = JSON.parse(await readFile(join(cwd, 'existing', 'realstack.blueprint.json'), 'utf8'))
  assert.deepEqual(saved.pages, [home])
})
