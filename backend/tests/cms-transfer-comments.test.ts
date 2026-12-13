import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { validateCanvasTree } from '../src/cms/canvas/canvas-validator.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'
import { recipeDetailTree } from '../src/cms/canvas/recipes.js'
import { exportSiteBundle, importSiteBundle } from '../src/cms/transfer/transfer-service.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'

test('comment builtin validates and SSR escapes post slug and title', () => {
  const tree = [{ type: 'ui.comment_list', props: { entityUid: 'comment', postSlug: '<x>', title: 'A & B' } }]
  assert.deepEqual(validateCanvasTree(tree), [])
  const html = renderCanvasNodes(tree as never)
  assert.match(html, /data-comment-list="&lt;x&gt;"/)
  assert.match(html, /A &amp; B/)
})

test('social and wiki recipe detail trees include comments or wiki toc', () => {
  const social = recipeDetailTree('post', 'ajouter-commentaire')
  assert.equal(social.find((n) => n.type === 'ui.comment_list')?.props.postSlug.path, 'slug')
  assert.equal(social.some((n) => n.type === 'ui.form_embed'), false)
  assert.equal(social.at(-1)?.type, 'ui.comment_list')
  const wiki = recipeDetailTree('wiki-page', 'proposer-edition')
  assert.ok(wiki.some((n) => n.type === 'ui.wiki_toc'))
  assert.equal(wiki.at(-1)?.props.formUid.value, 'proposer-edition')
})

test('transfer restores form definitions and site theme variables', async () => {
  const stores = createMemoryStores(), source = await stores.sites.create({ slug: 'source', name: 'Source', themeTokens: { primary: 'blue' }, siteVariables: { logoUrl: '/logo.svg' } })
  const forms = createMemoryFormStore()
  await forms.upsertForm({ siteId: source.id, uid: 'contact', name: 'Contact', fields: [] })
  const deps = { sites: stores.sites, entities: { listBySite: async () => [], findByUid: async () => null }, schemaService: {} as never, docs: { queryDocuments: async () => ({ items: [] }) }, media: { listBySite: async () => [] }, documentDeps: {} as never, forms } as never
  const bundle = await exportSiteBundle(deps, source.id)
  ;(bundle.site as { siteVariables?: Record<string, unknown> }).siteVariables = { logoUrl: '/logo.svg' }
  const target = await stores.sites.create({ slug: 'target', name: 'Target' })
  let restored: Record<string, unknown> = {}
  const sites = { ...stores.sites, update: async (id: string, patch: Record<string, unknown>) => { restored = patch; return stores.sites.update(id, patch as never) } }
  await importSiteBundle({ ...deps, sites }, target.id, bundle)
  assert.equal((await forms.findFormByUid(target.id, 'contact'))?.name, 'Contact')
  assert.deepEqual((await stores.sites.findById(target.id))?.themeTokens, { primary: 'blue' })
  assert.deepEqual(restored.siteVariables, { logoUrl: '/logo.svg' })
})
