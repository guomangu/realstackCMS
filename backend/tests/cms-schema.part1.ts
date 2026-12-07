import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, validateDocumentData, UID_REGEX, createMemoryStores, setup } from './cms-schema.support.js'
describe('Phase 1 — admin sites & schema (routes HTTP)', () => {
  it('crée un site puis 3 entités reliées avec champ inverse auto (categorie.articles)', async () => {
    const { app } = setup()
    const post = (path: string, body: unknown) =>
      app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

    const siteRes = await post('/api/v1/admin/sites', { slug: 'demo', name: 'Site Démo' })
    assert.equal(siteRes.status, 201)
    const site = (await siteRes.json()) as { id: string; slug: string }
    assert.equal(site.slug, 'demo')

    const catRes = await post('/api/v1/admin/sites/demo/entity-types', {
      uid: 'categorie', displayName: 'Catégorie', singularName: 'catégorie', pluralName: 'catégories',
      fields: [{ name: 'nom', label: 'Nom', fieldType: 'string', required: true }],
    })
    assert.equal(catRes.status, 201)
    await post('/api/v1/admin/sites/demo/entity-types', {
      uid: 'auteur', displayName: 'Auteur', singularName: 'auteur', pluralName: 'auteurs',
      fields: [{ name: 'nom', label: 'Nom', fieldType: 'string', required: true }],
    })
    const artRes = await post('/api/v1/admin/sites/demo/entity-types', {
      uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles',
      fields: [
        { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
        { name: 'publie', label: 'Publié', fieldType: 'boolean' },
        { name: 'lieu', label: 'Lieu', fieldType: 'geo_point' },
      ],
    })
    assert.equal(artRes.status, 201)

    const relRes = await post('/api/v1/admin/sites/demo/entity-types/article/fields', {
      name: 'categorie', label: 'Catégorie', fieldType: 'relation',
      relationConfig: { targetEntityUid: 'categorie', cardinality: 'manyToOne', inverseField: 'articles', onDelete: 'unlink' },
    })
    assert.equal(relRes.status, 201)
    const rel = (await relRes.json()) as { field: { name: string }; inverseField?: { name: string; relationConfig: { cardinality: string } } }
    assert.equal(rel.field.name, 'categorie')
    assert.equal(rel.inverseField?.name, 'articles')
    assert.equal(rel.inverseField?.relationConfig.cardinality, 'oneToMany')

    const catDetail = await app.request('/api/v1/admin/sites/demo/entity-types/categorie')
    const cat = (await catDetail.json()) as { fields: { name: string }[] }
    assert.ok(cat.fields.some((f) => f.name === 'articles'), 'champ inverse articles présent sur categorie')

    const badUid = await post('/api/v1/admin/sites/demo/entity-types', {
      uid: 'Invalide_UID', displayName: 'x', singularName: 'x', pluralName: 'x',
    })
    assert.equal(badUid.status, 400)
  })
})
