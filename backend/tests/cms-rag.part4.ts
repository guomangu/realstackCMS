import { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, mockEmbed, createEmbedder, isEmbeddingEnabled, hybridSearch, rrfScore, HybridHit, diffBlueprints, Blueprint, callMcpTool, McpDeps, Authorizer, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, createMemoryEmbeddingStore, ACTOR, DIM, cosine, setup } from './cms-rag.support.js'
describe('Phase 4 lot 4.2 — MCP cms_semantic_search + cms_blueprint_diff (D14/D03)', () => {
  it('cms_semantic_search retourne les hits RRF', async () => {
    const { mcpDeps, site } = await setup()
    const actor = { ...ACTOR, allowedSiteIds: [site.id], fieldRules: { deny: ['secret'] } }
    const res = (await callMcpTool(mcpDeps, 'cms_semantic_search', { siteSlug: 'demo', entityUid: 'article', q: 'château', limit: 10 }, actor)) as { items: { id: string; slug: string | null; score: number }[] }
    assert.equal(res.items.length, 2)
    const slugs = res.items.map((i) => i.slug).sort()
    assert.deepEqual(slugs, ['a', 'b'])
    assert.ok(res.items[0].score > 0)
  })

  it('cms_blueprint_diff : create + delete destructif avec warning', async () => {
    const { mcpDeps, site } = await setup()
    const local = {
      site: { slug: 'demo', name: 'Démo' },
      entityTypes: [{ uid: 'nouveau', displayName: 'Nouveau', singularName: 'nouveau', pluralName: 'nouveaux', fields: [{ name: 'titre', label: 'Titre', fieldType: 'string', required: true }] }],
    }
    const res = (await callMcpTool(mcpDeps, 'cms_blueprint_diff', { siteSlug: 'demo', blueprint: local }, { ...ACTOR, allowedSiteIds: [site.id] })) as { summary: Record<string, number>; warnings: string[]; entries: { uid: string; action: string; destructive: boolean }[] }
    assert.equal(res.summary.create, 1)
    assert.equal(res.summary.delete, 1)
    assert.ok(res.warnings.some((w) => w.includes('article')))
    const del = res.entries.find((e) => e.uid === 'article')
    assert.equal(del?.action, 'delete')
    assert.equal(del?.destructive, true)
  })
})
