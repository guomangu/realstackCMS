import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, clampLimit, parseSort, createMemoryStores, createMemoryDocStore, ActorContext, DocumentEnvelope, actor, setup, seedArticles } from './cms-documents.support.js'
describe('Phase 2 — Document Service Engine', () => {

  it('reproduit la requ\u00eate Strapi findMany avec filtres, tri, limit et populate', async () => {
    const { service, site } = await setup()
    const { a1 } = await seedArticles(service, site.id)
    const docs = service.documents(site.id, 'article')
    const page = await docs.findMany({
      filters: { publie: true },
      sort: 'createdAt:desc',
      limit: 10,
      populate: ['auteur', 'categorie'],
    })
    assert.equal(page.items.length, 1)
    assert.equal(page.items[0].id, a1.id)
    const rel = page.items[0].relations as Record<string, DocumentEnvelope>
    assert.equal((rel.auteur.data as { nom: string }).nom, 'Alice Martin')
    assert.equal((rel.categorie.data as { nom: string }).nom, 'Patrimoine')
  })


  it('filtres compos\u00e9s $or + filtre sur relation imbriqu\u00e9e', async () => {
    const { service, site } = await setup()
    await seedArticles(service, site.id)
    const docs = service.documents(site.id, 'article')
    const orPage = await docs.findMany({ filters: { $or: [{ prix: { $gte: 20 } }, { publie: { $eq: true } }] }, status: 'all' })
    assert.equal(orPage.items.length, 2)
    const nested = await docs.findMany({ filters: { categorie: { nom: { $eq: 'Patrimoine' } } }, status: 'all' })
    assert.equal(nested.items.length, 1)
    assert.equal((nested.items[0].data as { titre: string }).titre, 'Petite Venise')
  })


  it('filtre g\u00e9ospatial $near (filtre) + param near (tri par distance, ordre lng,lat)', async () => {
    const { service, site } = await setup()
    await seedArticles(service, site.id)
    const docs = service.documents(site.id, 'article')
    const filtered = await docs.findMany({ filters: { lieu: { $near: { lat: 48.08, lng: 7.36, radiusKm: 25 } } }, status: 'all' })
    assert.equal(filtered.items.length, 2)
    const near = await docs.findMany({ near: { lat: 48.08, lng: 7.36, radiusKm: 25 }, status: 'all' })
    assert.equal(near.items.length, 2)
    assert.equal((near.items[0].data as { titre: string }).titre, 'Petite Venise')
  })


  it('populate profond 3 niveaux + anti-cycle _circularRef sur graphe A<->B', async () => {
    const { service, site } = await setup()
    const { cat, a1 } = await seedArticles(service, site.id)
    const cats = service.documents(site.id, 'categorie')
    const deep = await cats.findMany({ populate: { articles: { populate: ['auteur'] } }, status: 'all' })
    const catEnv = deep.items.find((i) => i.id === cat.id)!
    const articles = catEnv.relations.articles as DocumentEnvelope[]
    assert.ok(Array.isArray(articles) && articles.length >= 1)
    const withAuteur = articles.find((a) => a.id === a1.id)!
    assert.equal((withAuteur.relations.auteur as DocumentEnvelope).data.nom, 'Alice Martin')

    const aDocs = service.documents(site.id, 'a')
    const bDocs = service.documents(site.id, 'b')
    const aDoc = await aDocs.create({ data: { nom: 'A1' } }, actor)
    const bDoc = await bDocs.create({ data: { nom: 'B1' } }, actor)
    await aDocs.update(aDoc.id, { relations: { b: bDoc.id } }, actor)
    const cyc = await aDocs.findMany({ populate: { b: { populate: ['a'] } }, status: 'all' })
    const bEnv = (cyc.items[0].relations as Record<string, DocumentEnvelope>).b as DocumentEnvelope[]
    const back = (bEnv[0].relations.a as DocumentEnvelope[])[0]
    assert.equal(back._circularRef, true)
    assert.equal(back.id, aDoc.id)
  })


  it('plafonne limit 999 \u00e0 200 et rejette un champ de filtre inconnu (400 INVALID_QUERY_FIELD)', async () => {
    const { service, app, site } = await setup()
    await seedArticles(service, site.id)
    assert.equal(clampLimit(999), 200)
    const docs = service.documents(site.id, 'article')
    const page = await docs.findMany({ limit: 999, status: 'all' })
    assert.equal(page.limit, 200)
    const bad = await app.request(`/api/v1/cms/demo/article?filters=${encodeURIComponent(JSON.stringify({ champ_inconnu: 1 }))}`)
    assert.equal(bad.status, 400)
    const body = (await bad.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'INVALID_QUERY_FIELD')
  })
})
