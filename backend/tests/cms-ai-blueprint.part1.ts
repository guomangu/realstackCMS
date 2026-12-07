import { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createTokenAuthorizer, generateToken, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, BlueprintRequest, BOOTSTRAP, blueprint, setup } from './cms-ai-blueprint.support.js'
describe('Phase 4 — sécurité tokens', () => {
  it('401 sans token, 403 avec scope insuffisant, 200 avec bootstrap', async () => {
    const { app, ai } = await setup()
    const noToken = await app.request('/api/v1/ai/capabilities')
    assert.equal(noToken.status, 401)
    const limited = generateToken()
    await ai.tokens.create({ name: 'limited', scopes: ['content:read'] }, limited.prefix, limited.hash)
    const badScope = await app.request('/api/v1/ai/capabilities', { headers: { authorization: `Bearer ${limited.plaintext}` } })
    assert.equal(badScope.status, 403)
    const ok = await app.request('/api/v1/ai/capabilities', { headers: { authorization: `Bearer ${BOOTSTRAP}` } })
    assert.equal(ok.status, 200)
    const manifest = (await ok.json()) as { protocolVersion: string; maxVisualCardDepth: number; fieldTypes: string[] }
    assert.equal(manifest.protocolVersion, '1.0')
    assert.equal(manifest.maxVisualCardDepth, 3)
    assert.ok(manifest.fieldTypes.includes('geo_point'))
  })
})
