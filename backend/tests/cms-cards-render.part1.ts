import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, validateCardTemplate, extractPopulateFromCard, executeView, matchPath, resolvePath, buildSitemap, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, ActorContext, DocumentEnvelope, CardTemplate, actor, setup, cardOf, seedCards } from './cms-cards-render.support.js'
describe('Phase 3 — cartes récursives', () => {
  it('valide 3 cartes imbriquées (categorie→article→auteur) et warn DEPTH_FALLBACK_TO_CHIP au 4e niveau', async () => {
    const { pres, registry, site } = await setup()
    const { cat, auteur4 } = await seedCards(pres, site.id)
    const schema = await registry.getSchema(site.id)
    const cardsByUid = new Map((await pres.cards.listBySite(site.id)).map((c) => [c.uid, c]))
    const ctx = { entityByUid: new Map(schema.entityTypes.map((e) => [e.uid, e])), cardByUid: cardsByUid }
    const ok = validateCardTemplate(cat, ctx)
    assert.equal(ok.valid, true)
    const deep = validateCardTemplate(auteur4, ctx)
    assert.ok(deep.warnings.some((w) => w.includes('DEPTH_FALLBACK_TO_CHIP')), `warnings: ${deep.warnings}`)
  })

  it('extractPopulateFromCard génère l\u2019arbre PopulateInput depuis les nested_card', async () => {
    const { pres, site } = await setup()
    await seedCards(pres, site.id)
    const cardsByUid = new Map((await pres.cards.listBySite(site.id)).map((c) => [c.uid, c]))
    const populate = extractPopulateFromCard('card-categorie', cardsByUid) as Record<string, { limit?: number; populate?: unknown }>
    assert.ok(populate.articles, 'relation articles peuplée')
    assert.equal(populate.articles.limit, 6)
    const nested = populate.articles.populate as Record<string, unknown>
    assert.ok(nested.auteur, 'auteur peuplé au niveau 2')
  })
})
