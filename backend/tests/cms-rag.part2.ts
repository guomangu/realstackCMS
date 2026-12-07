import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, mockEmbed, createEmbedder, isEmbeddingEnabled, hybridSearch, rrfScore, HybridHit, diffBlueprints, Blueprint, callMcpTool, McpDeps, Authorizer, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, createMemoryEmbeddingStore, ACTOR, DIM, cosine, setup } from './cms-rag.support.js'
describe('Phase 4 lot 4.2 — hybridSearch RRF (D14)', () => {
  it('fusionne hit lexical + hit sémantique, hydrate le sémantique pur, exclut les brouillons', async () => {
    const { service, site, embeddings, embedder, docA, docB } = await setup()
    const hits = await hybridSearch({ service: service.documents(site.id, 'article'), embeddings, embedder }, { siteId: site.id, entityUid: 'article', q: 'château' })
    assert.equal(hits.length, 2)
    const byId = new Map<string, HybridHit>(hits.map((h) => [h.doc.id, h]))
    const a = byId.get(docA.id)
    const b = byId.get(docB.id)
    assert.ok(a && b)
    assert.equal(a.lexical, true)
    assert.equal(a.semantic, true)
    assert.equal(b.lexical, false)
    assert.equal(b.semantic, true)
    assert.equal((b.doc.data as { titre: string }).titre, 'Jardins botaniques de Villandry', 'hit sémantique hydraté via findOne')
    assert.ok(a.score > b.score, 'le hit double contribution dépasse le hit sémantique seul')
    assert.ok(!hits.some((h) => (h.doc.data as { titre?: string }).titre === 'Brouillon château interne'), 'brouillon exclu')
  })
})
