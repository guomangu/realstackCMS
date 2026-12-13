import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createTokenAuthorizer, generateToken, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, BlueprintRequest, BOOTSTRAP, blueprint, setup } from './cms-ai-blueprint.support.js'
describe('Phase 4 — blueprint IA bout en bout', () => {
  it('dryRun n\u2019\u00e9crit rien, apply cr\u00e9e le site complet, idempotencyKey \u00e9vite les doublons, export + rollback + MCP', async () => {
    const { app, token, pres, service, stores, forms, ai } = await setup()
    const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` }
    const post = (path: string, body: unknown) => app.request(path, { method: 'POST', headers, body: JSON.stringify(body) })

    const dry = await post('/api/v1/ai/blueprint', { ...blueprint(), dryRun: true })
    assert.equal(dry.status, 200)
    const dryJson = (await dry.json()) as { applied: boolean; plan: { valid: boolean } }
    assert.equal(dryJson.applied, false)
    assert.equal(dryJson.plan.valid, true)
    assert.equal((await stores.sites.listActive()).length, 0, 'dryRun ne doit rien \u00e9crire')

    const apply = await post('/api/v1/ai/blueprint', blueprint())
    assert.equal(apply.status, 201)
    const applied = (await apply.json()) as { applied: boolean; siteSlug: string; snapshotId?: string; summary: { created: number } }
    assert.equal(applied.applied, true)
    assert.equal(applied.siteSlug, 'ia-site')
    assert.equal((await forms.listForms((await stores.sites.findBySlug('ia-site'))!.id))[0]?.uid, 'contact')
    assert.ok(applied.summary.created >= 8)

    const again = await post('/api/v1/ai/blueprint', blueprint())
    const replayed = (await again.json()) as { replayed?: boolean }
    assert.equal(replayed.replayed, true, 'idempotencyKey rejou\u00e9 sans doublon')
    const site = await stores.sites.findBySlug('ia-site')
    assert.ok(site)
    assert.equal((await pres.cards.listBySite(site.id)).length, 3)
    assert.equal((await pres.views.listBySite(site.id)).length, 2)
    assert.equal((await pres.pages.listBySite(site.id)).length, 2)
    const artPage = await service.documents(site.id, 'article').findMany({ status: 'all', populate: ['categorie', 'auteur'] })
    assert.equal(artPage.items.length, 1)
    const rel = artPage.items[0].relations as Record<string, { data: { nom: string } }>
    assert.equal(rel.categorie.data.nom, 'Patrimoine')
    assert.equal(rel.auteur.data.nom, 'Alice')

    const home = await app.request('/api/v1/render/ia-site/resolve?path=/')
    assert.equal(home.status, 200)
    const homeJson = (await home.json()) as { viewsData: Record<string, { items: unknown[] }> }
    assert.equal(homeJson.viewsData['v-list'].items.length, 1)

    const allowedSite = (await stores.sites.findBySlug('ia-site'))!, foreign = await stores.sites.create({ slug: 'foreign-export', name: 'Foreign' }), scoped = generateToken()
    await ai.tokens.create({ name: 'scoped-export', scopes: ['ai:read'], allowedSiteIds: [allowedSite.id] }, scoped.prefix, scoped.hash)
    const scopedHeaders = { authorization: `Bearer ${scoped.plaintext}` }
    for (const route of ['/api/v1/ai/export', '/api/v1/ai/sdk']) {
      assert.equal((await app.request(`${route}/ia-site`, { headers: scopedHeaders })).status, 200)
      assert.equal((await app.request(`${route}/${foreign.slug}`, { headers: scopedHeaders })).status, 403)
    }
    const exp = await app.request('/api/v1/ai/export/ia-site', { headers: { authorization: `Bearer ${token}` } })
    assert.equal(exp.status, 200)
    const exported = (await exp.json()) as { entityTypes: { uid: string }[]; site: { slug: string }; forms: { uid: string; steps?: unknown[] }[] }
    assert.equal(exported.site.slug, 'ia-site')
    assert.equal(exported.entityTypes.length, 3)
    assert.equal(exported.forms[0]?.uid, 'contact'); assert.equal(exported.forms[0]?.steps?.length, 1)

    const rollback = await post(`/api/v1/ai/snapshots/${applied.snapshotId}/rollback`, {})
    assert.equal(rollback.status, 200)
    const rb = (await rollback.json()) as { restored: boolean }
    assert.equal(rb.restored, true)

    const mcp = await post('/api/v1/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'cms_query_documents', arguments: { siteSlug: 'ia-site', entityUid: 'article', query: { status: 'all' } } } })
    assert.equal(mcp.status, 200)
    const mcpJson = (await mcp.json()) as { result: { content: { text: string }[] } }
    const payload = JSON.parse(mcpJson.result.content[0].text) as { items: unknown[] }
    assert.equal(payload.items.length, 1)
  })
})
