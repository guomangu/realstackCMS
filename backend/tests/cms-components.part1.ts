import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, validateDocumentData, buildSearchText, exportBlueprintComponents, applyBlueprintComponents, dataComponentNodes, ComponentDef, ActorContext, EntityTypeDef, createMemoryStores, createMemoryDocStore, createMemoryComponentStore, ACTOR, HERO, PAGE_ENTITY } from './cms-components.support.js'
describe('Phase 3 lot 3.1 — composants & blocs (D08)', () => {
  it('validation Zod : blocks polymorphe (union sur _type), composant requis, type inconnu rejeté', () => {
    const components = new Map([['hero', HERO]])
    const ok = validateDocumentData(PAGE_ENTITY, { titre: 'Landing', contenu: [{ _type: 'hero', titre: 'Bienvenue' }] }, components)
    assert.equal(ok.success, true)
    const badType = validateDocumentData(PAGE_ENTITY, { titre: 'X', contenu: [{ _type: 'inconnu' }] }, components)
    assert.equal(badType.success, false)
    const missing = validateDocumentData(PAGE_ENTITY, { titre: 'X', contenu: [{ _type: 'hero' }] }, components)
    assert.equal(missing.success, false)
    assert.ok(missing.errors.some((e) => e.path.includes('titre')))
    const noComponents = validateDocumentData(PAGE_ENTITY, { titre: 'X', contenu: [{ _type: 'hero', titre: 'A' }] })
    assert.equal(noComponents.success, true, 'sans registre de composants : tableau lâche accepté')
  })

  it('buildSearchText indexe le texte imbriqué des blocs', () => {
    const text = buildSearchText(PAGE_ENTITY, { titre: 'Landing', contenu: [{ _type: 'hero', titre: 'Bienvenue chez nous' }] })
    assert.ok(text.includes('Landing') && text.includes('Bienvenue chez nous'))
  })

  it('dataComponentNodes : sérialise les blocs en nœuds SDUI ComponentBlock', () => {
    const nodes = dataComponentNodes({ contenu: [{ _type: 'hero', titre: 'A' }, { _type: 'cta', texte: 'B' }] })
    assert.equal(nodes.length, 2)
    assert.equal(nodes[0].type, 'ComponentBlock')
    assert.equal(nodes[0].props.componentUid, 'hero')
  })

  it('blueprint : export/apply des composants (création puis mise à jour idempotente)', async () => {
    const components = createMemoryComponentStore()
    await components.create('s1', { uid: 'hero', displayName: 'Hero', fields: HERO.fields })
    const exported = await exportBlueprintComponents({ components }, 's1')
    assert.equal(exported.length, 1)
    assert.equal(exported[0].uid, 'hero')
    const r1 = await applyBlueprintComponents({ components }, 's1', exported)
    assert.deepEqual(r1, { created: 0, updated: 1 })
    const r2 = await applyBlueprintComponents({ components }, 's1', [{ ...exported[0], displayName: 'Hero v2' }])
    assert.deepEqual(r2, { created: 0, updated: 1 })
    assert.equal((await components.findByUid('s1', 'hero'))?.displayName, 'Hero v2')
  })

  it('routes admin CRUD composants + service documents valide les blocs via le store', async () => {
    const stores = createMemoryStores()
    const components = createMemoryComponentStore()
    const docStore = createMemoryDocStore()
    const events = createEventBus()
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
    const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    const service = createDocumentService({ store: docStore, registry, tagCache: createMemoryTagCache(), events, components, siteResolver: (id) => stores.sites.findById(id) })
    const site = await stores.sites.create({ slug: 'demo', name: 'Démo' })
    await schemaService.createEntity(site.id, { uid: 'page', displayName: 'Page', singularName: 'page', pluralName: 'pages' }, [
      { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
      { name: 'contenu', label: 'Blocs', fieldType: 'blocks', required: false },
    ])
    await components.create(site.id, { uid: 'hero', displayName: 'Hero', fields: [{ name: 'titre', label: 'Titre', fieldType: 'string', required: true, validationRules: {}, uiHints: {}, position: 0 }] })
    const app = createApp({ adminComponents: { sites: stores.sites, components } })
    const list = await app.request('/api/v1/admin/sites/demo/components')
    assert.equal(((await list.json()) as { items: unknown[] }).items.length, 1)
    const dup = await app.request('/api/v1/admin/sites/demo/components', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: 'hero', displayName: 'Hero bis', fields: [] }) })
    assert.equal(dup.status, 409)
    const created = await app.request('/api/v1/admin/sites/demo/components', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: 'cta', displayName: 'CTA', fields: [{ name: 'texte', label: 'Texte', fieldType: 'string', required: true, validationRules: {}, uiHints: {}, position: 0 }] }) })
    assert.equal(created.status, 201)
    // document avec blocs valides vs invalide via le service (validation câblée au store)
    const doc = await service.documents(site.id, 'page').create({ data: { titre: 'Landing', contenu: [{ _type: 'hero', titre: 'Top' }] }, status: 'draft', slug: 'landing' }, ACTOR)
    assert.ok(doc.id)
    await assert.rejects(
      service.documents(site.id, 'page').create({ data: { titre: 'Bad', contenu: [{ _type: 'hero' }] }, status: 'draft', slug: 'bad' }, ACTOR),
      (e) => e instanceof ApiError && e.code === 'VALIDATION_ERROR'
    )
    const del = await app.request('/api/v1/admin/sites/demo/components/cta', { method: 'DELETE' })
    assert.equal(del.status, 200)
  })
})
