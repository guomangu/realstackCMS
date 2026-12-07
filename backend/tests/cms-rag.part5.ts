import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, mockEmbed, createEmbedder, isEmbeddingEnabled, hybridSearch, rrfScore, HybridHit, diffBlueprints, Blueprint, callMcpTool, McpDeps, Authorizer, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, createMemoryEmbeddingStore, ACTOR, DIM, cosine, setup } from './cms-rag.support.js'
describe('Phase 4 lot 4.2 — diffBlueprints unitaire', () => {
  it('create/update/delete/unchanged + alertes destructives', () => {
    const remote = { entityTypes: [{ uid: 'a', v: 1 }, { uid: 'b', v: 2 }], components: [], cardTemplates: [], views: [], pages: [] } as unknown as Blueprint
    const local = { entityTypes: [{ uid: 'a', v: 1 }, { uid: 'c', v: 3 }], components: [], cardTemplates: [], views: [], pages: [] } as unknown as Blueprint
    const diff = diffBlueprints(local, remote)
    assert.equal(diff.summary.unchanged, 1)
    assert.equal(diff.summary.create, 1)
    assert.equal(diff.summary.delete, 1)
    assert.equal(diff.warnings.length, 1)
    assert.ok(diff.entries.find((e) => e.uid === 'b')?.destructive)
    const changed = diffBlueprints({ ...local, entityTypes: [{ uid: 'a', v: 99 }] } as unknown as Blueprint, remote)
    assert.equal(changed.summary.update, 1)
  })
})
