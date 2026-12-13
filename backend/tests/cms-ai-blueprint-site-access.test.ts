import { assert, describe, it, generateToken, setup } from './cms-ai-blueprint.support.js'

describe('blueprint routes enforce canonical token site allowlists', () => {
  it('allows the target site ID and rejects other or unknown body slugs on both routes', async () => {
    const { app, stores, ai } = await setup()
    const allowed = await stores.sites.create({ slug: 'allowed-site', name: 'Allowed site' })
    await stores.sites.create({ slug: 'other-site', name: 'Other site' })
    const generated = generateToken()
    await ai.tokens.create({ name: 'site-limited', scopes: ['blueprint:apply'], allowedSiteIds: [allowed.id] }, generated.prefix, generated.hash)
    const headers = { authorization: `Bearer ${generated.plaintext}`, 'content-type': 'application/json' }
    const request = (slug: string) => ({ dryRun: true, blueprint: { site: { slug, name: 'Provisioned site' }, entityTypes: [] } })
    const post = (path: string, slug: string) => app.request(path, { method: 'POST', headers, body: JSON.stringify(request(slug)) })

    assert.equal((await post('/api/v1/ai/blueprint/macro', 'allowed-site')).status, 200)
    assert.equal((await post('/api/v1/ai/blueprint', 'allowed-site')).status, 200)
    const underScoped = generateToken()
    await ai.tokens.create({ name: 'site-write-only', scopes: ['site:write'], allowedSiteIds: [allowed.id] }, underScoped.prefix, underScoped.hash)
    const deniedScope = await app.request('/api/v1/ai/blueprint/macro', { method: 'POST', headers: { ...headers, authorization: `Bearer ${underScoped.plaintext}` }, body: JSON.stringify(request('allowed-site')) })
    assert.equal(deniedScope.status, 403)
    assert.equal(((await deniedScope.json()) as { error: { code: string } }).error.code, 'INSUFFICIENT_SCOPE')
    for (const path of ['/api/v1/ai/blueprint/macro', '/api/v1/ai/blueprint']) {
      const other = await post(path, 'other-site')
      assert.equal(other.status, 403)
      assert.equal(((await other.json()) as { error: { code: string } }).error.code, 'SITE_NOT_ALLOWED')
      const unknown = await post(path, 'unknown-site')
      assert.equal(unknown.status, 403)
      assert.equal(((await unknown.json()) as { error: { code: string } }).error.code, 'SITE_NOT_ALLOWED')
    }
    assert.equal(await stores.sites.findBySlug('unknown-site'), null)
  })

  it('requires an allowed query site for capabilities and snapshots and filters capability site names', async () => {
    const { app, stores, ai } = await setup()
    const allowed = await stores.sites.create({ slug: 'allowed-query-site', name: 'Allowed site' })
    await stores.sites.create({ slug: 'other-query-site', name: 'Other site' })
    const generated = generateToken()
    await ai.tokens.create({ name: 'read-limited', scopes: ['ai:read'], allowedSiteIds: [allowed.id] }, generated.prefix, generated.hash)
    const headers = { authorization: `Bearer ${generated.plaintext}` }

    for (const path of ['/api/v1/ai/capabilities', '/api/v1/ai/snapshots']) {
      const missing = await app.request(path, { headers })
      assert.equal(missing.status, 403)
      assert.equal(((await missing.json()) as { error: { code: string } }).error.code, 'SITE_SCOPE_REQUIRED')
      for (const slug of ['other-query-site', 'unknown-query-site']) {
        const denied = await app.request(`${path}?siteSlug=${slug}`, { headers })
        assert.equal(denied.status, 403)
        assert.equal(((await denied.json()) as { error: { code: string } }).error.code, 'SITE_NOT_ALLOWED')
      }
    }
    const allowedCapabilities = await app.request('/api/v1/ai/capabilities?siteSlug=allowed-query-site', { headers })
    assert.equal(allowedCapabilities.status, 200)
    const manifest = await allowedCapabilities.json() as { sites: { slug: string }[] }
    assert.deepEqual(manifest.sites.map((site) => site.slug), ['allowed-query-site'])
    assert.equal((await app.request('/api/v1/ai/snapshots?siteSlug=allowed-query-site', { headers })).status, 200)
  })
})
