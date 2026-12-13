import assert from 'node:assert/strict'
import test from 'node:test'
import { compileMacroBlueprint } from '../src/cms/ai/ai-macro-blueprint.js'
import { BOOTSTRAP, setup } from './cms-ai-blueprint.support.js'

const kinds = (tree: unknown) => JSON.stringify(tree)

test('social-community macro compiles and applies an interactive home and detail layout', async () => {
  const compiled = compileMacroBlueprint({ site: { slug: 'social-macro', name: 'Social macro' }, recipes: ['social-community'] })
  assert.equal(compiled.ok, true)
  if (!compiled.ok) return
  const blueprint = compiled.request.blueprint
  assert.equal(blueprint.site.siteVariables?.recipeId, 'social-community')
  const home = blueprint.pages.find(page => page.path === '/')!
  const detail = blueprint.pages.find(page => page.path === '/posts/:slug')!
  assert.match(kinds(home.tree), /VisualQueryList.*ContentCard/)
  assert.match(kinds(home.tree), /ui\.community_timeline/)
  assert.match(kinds(home.tree), /social-composer/)
  assert.match(kinds(home.tree), /"items":\[\{"type":"VisualQueryList"/)
  assert.match(kinds(home.tree), /"itemTemplate":\[/)
  assert.match(kinds(home.tree), /loop_item.*url/)
  assert.match(kinds(home.tree), /ui\.reaction_bar/)
  assert.match(kinds(detail.tree), /ui\.reaction_bar.*ui\.comment_list/)
  assert.doesNotMatch(kinds(detail.tree), /ui\.form_embed/)
  assert.equal(blueprint.seedDocuments.length, 0)
  assert.equal(blueprint.entityTypes.some(entity => entity.uid === 'comment'), true)
  assert.equal(blueprint.views[0]?.uid, 'view-post')
  assert.equal(blueprint.views[0]?.cardTemplateUid, 'card-post')
  assert.ok(blueprint.cardTemplates[0]?.slots.media)
  assert.ok(blueprint.cardTemplates[0]?.slots.body)

  const { app, stores, pres } = await setup()
  const response = await app.request('/api/v1/ai/blueprint/macro', {
    method: 'POST', headers: { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' },
    body: JSON.stringify({ site: { slug: 'social-macro', name: 'Social macro' }, recipes: ['social-community'] }),
  })
  assert.equal(response.status, 201)
  const site = (await stores.sites.findBySlug('social-macro'))!
  assert.equal(site.siteVariables?.recipeId, 'social-community')
  const pages = await pres.pages.listBySite(site.id)
  assert.equal(pages.filter(page => page.path === '/').length, 1)
  assert.match(kinds(pages.find(page => page.path === '/')?.tree), /VisualQueryList.*ui\.reaction_bar/)
  assert.match(kinds(pages.find(page => page.path === '/posts/:slug')?.tree), /ui\.comment_list/)
  assert.equal((await pres.views.findByUid(site.id, 'view-post'))?.cardTemplateUid, 'card-post')
  assert.ok((await pres.cards.findByUid(site.id, 'card-post'))?.slots.media)
})
