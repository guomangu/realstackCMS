import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, validateDocumentData, UID_REGEX, createMemoryStores, setup } from './cms-schema.support.js'
describe('Phase 1 — compilation Zod dynamique', () => {
  it('accepte un payload valide, rejette champ requis manquant, geo hors bornes, uid invalide', async () => {
    const { stores, registry, service } = setup()
    const site = await stores.sites.create({ slug: 'zod', name: 'Zod' })
    await service.createEntity(site.id, {
      uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles',
    }, [
      { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
      { name: 'prix', label: 'Prix', fieldType: 'number', validationRules: { min: 0, max: 10000 } },
      { name: 'lieu', label: 'Lieu', fieldType: 'geo_point' },
      { name: 'etiquette', label: 'Étiquette', fieldType: 'enum', validationRules: { options: [{ value: 'a' }, { value: 'b' }] } },
    ])
    const entity = await registry.entity(site.id, 'article')

    const ok = validateDocumentData(entity, { titre: 'Hello', prix: 12.5, lieu: { lat: 48.85, lng: 2.35 }, etiquette: 'a' })
    assert.equal(ok.success, true)

    const missing = validateDocumentData(entity, { prix: 1 })
    assert.equal(missing.success, false)
    assert.ok(missing.errors.some((e) => e.path === 'titre'))

    const badGeo = validateDocumentData(entity, { titre: 'x', lieu: { lat: 91, lng: 0 } })
    assert.equal(badGeo.success, false)

    const badEnum = validateDocumentData(entity, { titre: 'x', etiquette: 'zzz' })
    assert.equal(badEnum.success, false)

    assert.equal(UID_REGEX.test('article'), true)
    assert.equal(UID_REGEX.test('9bad'), false)
  })

  it('invalide le cache SchemaRegistry après ajout d\u2019un champ', async () => {
    const { stores, registry, service } = setup()
    const site = await stores.sites.create({ slug: 'cache', name: 'Cache' })
    await service.createEntity(site.id, { uid: 'page', displayName: 'Page', singularName: 'page', pluralName: 'pages' }, [])
    const before = await registry.entity(site.id, 'page')
    assert.equal(before.fields.length, 0)
    await service.addField(site.id, 'page', { name: 'corps', label: 'Corps', fieldType: 'text' })
    const after = await registry.entity(site.id, 'page')
    assert.equal(after.fields.length, 1)
    assert.equal(after.fields[0].name, 'corps')
  })
})
