import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, mockEmbed, createEmbedder, isEmbeddingEnabled, hybridSearch, rrfScore, HybridHit, diffBlueprints, Blueprint, callMcpTool, McpDeps, Authorizer, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, createMemoryEmbeddingStore, ACTOR, DIM, cosine, setup } from './cms-rag.support.js'
describe('Phase 4 lot 4.2 — embeddings (D14)', () => {
  it('mockEmbed déterministe, normé, cosinus significatif sur les tokens communs', () => {
    const a1 = mockEmbed('château visite', DIM)
    const a2 = mockEmbed('château visite', DIM)
    assert.deepEqual(a1, a2)
    assert.equal(a1.length, DIM)
    assert.ok(Math.abs(Math.sqrt(a1.reduce((s, v) => s + v * v, 0)) - 1) < 1e-9, 'vecteur unitaire')
    const shared = cosine(mockEmbed('château visite', DIM), mockEmbed('château fort', DIM))
    const disjoint = cosine(mockEmbed('château visite', DIM), mockEmbed('jardin botanique', DIM))
    assert.ok(shared > disjoint, `cosinus ${shared} > ${disjoint}`)
    assert.ok(shared > 0)
  })

  it('createEmbedder : mock par défaut, openai sans clé rejeté, isEmbeddingEnabled', () => {
    const mock = createEmbedder({ EMBEDDING_PROVIDER: 'mock', EMBEDDING_DIM: '32' })
    assert.equal(mock.dim, 32)
    assert.throws(() => createEmbedder({ EMBEDDING_PROVIDER: 'openai' }), /OPENAI_API_KEY/)
    assert.equal(isEmbeddingEnabled({}), true)
    assert.equal(isEmbeddingEnabled({ EMBEDDING_PROVIDER: 'off' }), false)
  })

  it('rrfScore : somme des 1/(k+rang)', () => {
    assert.ok(Math.abs(rrfScore([1]) - 1 / 61) < 1e-12)
    assert.ok(Math.abs(rrfScore([1, 2]) - (1 / 61 + 1 / 62)) < 1e-12)
  })
})
