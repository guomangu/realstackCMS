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

it('utilise l’origine API demandée pour la compilation avec le jeton en mémoire', async t => {
  const cwd = await tempProject(t)
  const previous = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init })
    return new Response(JSON.stringify({
      compiled: true, request: { blueprint: { site: { slug: 'demo' }, entityTypes: [], pages: [] } },
    }), { status: 200 })
  }
  try {
    await projectInitCommand({
      cwd, config,
      args: ['remote', '--slug', 'demo', '--preset', 'blog', '--api-url', 'https://other.example.com'],
    })
  } finally {
    globalThis.fetch = previous
  }
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://other.example.com/api/v1/ai/site-presets/compile')
  assert.equal(calls[0].init.headers.authorization, 'Bearer ' + config.token)
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(JSON.parse(calls[0].init.body).dryRun, true)
})
