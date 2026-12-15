import { assert, describe, it, createApp, createMemoryTagCache, normalizeHostname, normalizeHostnameSafe, createDomain, setPrimaryDomain, verifyDomainNow, verifyDomainOwnership, DnsResolver, DomainDef, createMemoryDomainStore, ApiError, createMemoryStores, fakeResolver, depsWith } from './cms-domains.support.js'
describe('HTTP domaines (routes admin + resolver + tls-ask)', () => {
  function buildApp(extra: { secret?: string; resolver?: DnsResolver } = {}) {
    const deps = depsWith({ resolver: extra.resolver })
    const app = createApp({
      domainResolver: { domains: deps.domains },
      internalTls: { domains: deps.domains, secret: extra.secret },
      adminDomains: { sites: deps.sites, domains: deps.domains, tagCache: deps.tagCache },
      corsOrigins: ['http://localhost:8081'],
    })
    return { app, deps }
  }

  it('CRUD admin + verify + primary via HTTP', async () => {
    const { app, deps } = buildApp({ resolver: fakeResolver({}) })
    await deps.sites.create({ slug: 'demo', name: 'Démo' })

    const created = await app.request('/api/v1/admin/sites/demo/domains', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ hostname: 'www.demo.ch', role: 'primary' }),
    })
    assert.equal(created.status, 201)
    const { domain, dnsInstructions } = (await created.json()) as never as { domain: DomainDef; dnsInstructions: { txt: { name: string; value: string } } }
    assert.equal(domain.role, 'primary')
    assert.ok(dnsInstructions.txt.value.startsWith('rsk_verify_'))

    const list = await app.request('/api/v1/admin/sites/demo/domains')
    assert.equal(((await list.json()) as { items: DomainDef[] }).items.length, 1)

    const ver = await app.request(`/api/v1/admin/sites/demo/domains/${domain.id}/verify`, { method: 'POST' })
    assert.equal(((await ver.json()) as DomainDef).dnsStatus, 'failed')

    const alias = await app.request('/api/v1/admin/sites/demo/domains', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ hostname: 'blog.demo.ch', redirectToPrimary: true }),
    })
    const aliasDomain = ((await alias.json()) as never as { domain: DomainDef }).domain
    const primary = await app.request(`/api/v1/admin/sites/demo/domains/${aliasDomain.id}/primary`, { method: 'PATCH' })
    assert.equal(((await primary.json()) as DomainDef).role, 'primary')

    const del = await app.request(`/api/v1/admin/sites/demo/domains/${aliasDomain.id}`, { method: 'DELETE' })
    assert.equal(del.status, 200)
  })

  it('middleware Host : 301 vers le primary (chemin+query conservés) puis CORS dynamique', async () => {
    const { app, deps } = buildApp()
    const site = await deps.sites.create({ slug: 'demo', name: 'Démo' })
    const { domain: primary } = await createDomain(deps, 'demo', { hostname: 'www.demo.ch', role: 'primary' })
    const { domain: alias } = await createDomain(deps, 'demo', { hostname: 'blog.demo.ch', redirectToPrimary: true })
    assert.equal(alias.redirectToPrimary, true)
    const pending = await app.request('/s/demo/page?x=1', { headers: { Host: 'blog.demo.ch' } })
    assert.notEqual(pending.status, 301)
    const unverified = await app.request('/', { headers: { Host: 'www.demo.ch', Origin: 'https://www.demo.ch' } })
    assert.equal(unverified.headers.get('access-control-allow-origin'), null)
    await deps.domains.setDnsStatus(primary.id, 'verified', new Date())
    await deps.domains.setDnsStatus(alias.id, 'verified', new Date())

    const res = await app.request('/s/demo/page?x=1', { headers: { Host: 'blog.demo.ch' } })
    assert.equal(res.status, 301)
    assert.equal(res.headers.get('location'), 'https://www.demo.ch/s/demo/page?x=1')

    const ok = await app.request('/', { headers: { Host: 'www.demo.ch', Origin: 'https://www.demo.ch' } })
    assert.equal(ok.headers.get('access-control-allow-origin'), 'https://www.demo.ch')

    const unknown = await app.request('/', { headers: { Host: 'inconnu.example', Origin: 'https://inconnu.example' } })
    assert.equal(unknown.headers.get('access-control-allow-origin'), null)
    assert.ok(site.id)
  })

  it('tls-ask : 200 si vérifié, 403 sinon, secret timing-safe optionnel', async () => {
    const resolver = fakeResolver({})
    const { app, deps } = buildApp({ resolver, secret: 's3cret' })
    await deps.sites.create({ slug: 'demo', name: 'Démo' })
    const { domain } = await createDomain(deps, 'demo', { hostname: 'www.demo.ch' })

    assert.equal((await app.request('/internal/tls-ask?domain=www.demo.ch')).status, 403) // pas de secret fourni
    assert.equal(
      (await app.request('/internal/tls-ask?domain=www.demo.ch', { headers: { 'x-internal-secret': 'faux' } })).status,
      403
    )
    assert.equal(
      (await app.request('/internal/tls-ask?domain=www.demo.ch', { headers: { 'x-internal-secret': 's3cret' } })).status,
      403 // dns pending
    )
    await verifyDomainNow(deps, domain.id, {
      resolver: fakeResolver({ txt: [[domain.verificationToken]] }),
    })
    const ok = await app.request('/internal/tls-ask?domain=www.demo.ch', { headers: { 'x-internal-secret': 's3cret' } })
    assert.equal(ok.status, 200)
  })
})
