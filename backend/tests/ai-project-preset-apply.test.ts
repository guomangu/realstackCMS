import test from 'node:test'
import assert from 'node:assert/strict'
import { withProjectHome } from '../../packages/cli/src/commands/project-home.mjs'
import { setup, BOOTSTRAP } from './cms-ai-blueprint.support.js'

test('les six projets CLI compilent, simulent puis publient leur accueil et navigation', async () => {
  const { app, stores, pres, service } = await setup()
  const headers = { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' }
  const post = (path: string, body: unknown) => app.request(path, { method: 'POST', headers, body: JSON.stringify(body) })
  for (const preset of ['blog', 'ecommerce', 'saas', 'community', 'portfolio', 'directory']) {
    const slug = `project-${preset}`
    const compiled = await post('/api/v1/ai/site-presets/compile', { preset, slug, dryRun: true })
    const compiledText = await compiled.text()
    assert.equal(compiled.status, 200, `${preset}: ${compiledText}`)
    const request = JSON.parse(compiledText).request
    const blueprint = withProjectHome(request.blueprint)
    const apply = { ...request, blueprint }
    const dry = await post('/api/v1/ai/blueprint', { ...apply, dryRun: true })
    const dryText = await dry.text()
    assert.equal(dry.status, 200, `${preset}: ${dryText}`)
    assert.equal(JSON.parse(dryText).applied, false)
    assert.equal(await stores.sites.findBySlug(slug), null)
    const result = await post('/api/v1/ai/blueprint', { ...apply, dryRun: false })
    const resultText = await result.text()
    assert.equal(result.status, 201, `${preset}: ${resultText}`)
    const site = await stores.sites.findBySlug(slug)
    assert.ok(site, preset)
    assert.equal(site.status, 'published', preset)
    assert.ok(site.navigation.some((item: any) => item.path === '/'), preset)
    const pages = await pres.pages.listBySite(site.id)
    const home = pages.find(page => page.path === '/')
    assert.equal(home?.status, 'published', preset)
    assert.ok(home?.tree?.length, preset)
    const rendered = await app.request(`/api/v1/render/${slug}/resolve?path=/`)
    assert.equal(rendered.status, 200, preset)
    const entity = blueprint.entityTypes[0].uid
    const docs = await service.documents(site.id, entity).findMany({ status: 'published' })
    assert.equal(docs.items.length, blueprint.seedDocuments.length, preset)
  }
})
