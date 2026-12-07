import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, mockEmbed, createEmbedder, isEmbeddingEnabled, hybridSearch, rrfScore, HybridHit, diffBlueprints, Blueprint, callMcpTool, McpDeps, Authorizer, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, createMemoryEmbeddingStore, ACTOR, DIM, cosine, setup } from './cms-rag.support.js'
describe('Phase 4 lot 4.2 — route sémantique + RBAC (D14)', () => {
  it('401 sans token, 404 site inconnu, 200 avec filtrage des champs interdits', async () => {
    const { app } = await setup()
    const noAuth = await app.request('/api/v1/cms/demo/article/semantic', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: 'château' }) })
    assert.equal(noAuth.status, 401)
    const unknown = await app.request('/api/v1/cms/inconnu/article/semantic', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ok' }, body: JSON.stringify({ q: 'château' }) })
    assert.equal(unknown.status, 404)
    const ok = await app.request('/api/v1/cms/demo/article/semantic', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ok' }, body: JSON.stringify({ q: 'château', limit: 10 }) })
    assert.equal(ok.status, 200)
    const body = (await ok.json()) as { items: { id: string; score: number; lexical: boolean; semantic: boolean; data: Record<string, unknown> }[] }
    assert.equal(body.items.length, 2)
    assert.ok(body.items.every((i) => !('secret' in i.data)), 'champ secret masqué par fieldRules')
    assert.ok(body.items.every((i) => typeof i.score === 'number' && typeof i.lexical === 'boolean' && typeof i.semantic === 'boolean'))
  })
})
