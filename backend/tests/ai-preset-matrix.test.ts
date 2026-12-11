import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, BOOTSTRAP } from './cms-ai-blueprint.support.js'

const presets = ['blog', 'ecommerce', 'saas', 'community', 'portfolio', 'directory']

test('all supported site presets compile into complete blueprints', async () => {
  const { app } = await setup()
  const headers = { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' }
  for (const preset of presets) {
    const slug = `matrix-${preset}`
    const response = await app.request('/api/v1/ai/site-presets/compile', {
      method: 'POST', headers, body: JSON.stringify({ preset, slug, dryRun: true }),
    })
    assert.equal(response.status, 200, `${preset} should compile`)
    const body = await response.json() as any
    const blueprint = body.request.blueprint
    assert.equal(body.compiled, true)
    assert.equal(body.dryRun, true)
    assert.equal(blueprint.site.slug, slug)
    assert.ok(blueprint.entityTypes.some((entity: any) => entity.uid))
    assert.ok(blueprint.pages.some((page: any) => page.boundEntityUid === blueprint.entityTypes[0].uid))
    assert.ok(blueprint.cardTemplates.some((card: any) => card.entityUid === blueprint.entityTypes[0].uid))
    assert.ok(blueprint.views.some((view: any) => view.entityUid === blueprint.entityTypes[0].uid))
    for (const field of blueprint.entityTypes[0].fields.filter((item: any) => item.fieldType === 'taxonomy')) {
      const taxonomyUid = field.uiHints?.taxonomyUid
      assert.ok(taxonomyUid, `${preset}.${field.name} needs taxonomyUid`)
      const taxonomy = blueprint.taxonomies?.find((item: any) => item.uid === taxonomyUid)
      assert.ok(taxonomy?.terms?.length, `${preset}.${field.name} needs declared terms`)
      const terms = new Set(taxonomy.terms.map((term: any) => term.slug))
      for (const seed of blueprint.seedDocuments) {
        const values = seed.data[field.name]
        if (typeof values === 'string') assert.ok(terms.has(values), `${preset} seed ${field.name} must use a declared slug`)
      }
    }
  }
})

test('unknown preset is rejected with a client error', async () => {
  const { app } = await setup()
  const response = await app.request('/api/v1/ai/site-presets/compile', {
    method: 'POST', headers: { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' },
    body: JSON.stringify({ preset: 'wiki-knowledge', slug: 'wiki' }),
  })
  assert.equal(response.status, 400)
  const body = await response.json() as any
  assert.equal(body.error.code, 'PRESET_INVALID')
  assert.deepEqual(body.error.details.errors, ['preset: expected ecommerce|saas|community|blog|portfolio|directory'])
})

test('invalid preset slug reuses the canonical site UID rule', async () => {
  const { app } = await setup()
  const response = await app.request('/api/v1/ai/site-presets/compile', {
    method: 'POST', headers: { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' },
    body: JSON.stringify({ preset: 'blog', slug: 'invalid slug' }),
  })
  assert.equal(response.status, 400)
  const body = await response.json() as any
  assert.equal(body.error.code, 'PRESET_INVALID')
  assert.deepEqual(body.error.details.errors, ['slug: invalid site slug'])
})
