import { assert, describe, it, createApp, createMemoryTagCache, normalizeHostname, normalizeHostnameSafe, createDomain, setPrimaryDomain, verifyDomainNow, verifyDomainOwnership, DnsResolver, DomainDef, createMemoryDomainStore, ApiError, createMemoryStores, fakeResolver, depsWith } from './cms-domains.support.js'
describe('service domaines', () => {
  it('crée un domaine avec jeton + instructions DNS, 404 site inconnu, 409 doublon', async () => {
    const deps = depsWith()
    const site = await deps.sites.create({ slug: 'demo', name: 'Démo' })
    assert.equal(site.slug, 'demo')

    const { domain, dnsInstructions } = await createDomain(deps, 'demo', { hostname: 'WWW.Demo.ch' })
    assert.equal(domain.hostname, 'www.demo.ch')
    assert.match(domain.verificationToken, /^rsk_verify_/)
    assert.equal(dnsInstructions.txt.name, `_realstack-verify.www.demo.ch`)
    assert.equal(dnsInstructions.txt.value, domain.verificationToken)

    await assert.rejects(() => createDomain(deps, 'demo', { hostname: 'www.demo.ch' }), (e: unknown) => e instanceof ApiError && e.code === 'DOMAIN_CONFLICT')
    await assert.rejects(() => createDomain(deps, 'inconnu', { hostname: 'a.inconnu.ch' }), (e: unknown) => e instanceof ApiError && e.code === 'SITE_NOT_FOUND')
  })

  it('vérifie le DNS (TXT + CNAME cible) et met à jour le statut', async () => {
    const deps = depsWith({ cnameTarget: 'cms.example.net' })
    await deps.sites.create({ slug: 'demo', name: 'Démo' })
    const { domain } = await createDomain(deps, 'demo', { hostname: 'www.demo.ch' })

    const bad = await verifyDomainNow(deps, domain.id, {
      resolver: fakeResolver({ txt: [['rsk_verify_autre']], cname: ['cms.example.net'] }),
    })
    assert.equal(bad.dnsStatus, 'failed')

    const ok = await verifyDomainNow(deps, domain.id, {
      resolver: fakeResolver({ txt: [[domain.verificationToken]], cname: ['cms.example.net.'] }),
    })
    assert.equal(ok.dnsStatus, 'verified')
    assert.ok(ok.verifiedAt)
  })

  it('setPrimary bascule le rôle en transaction (un seul primary)', async () => {
    const deps = depsWith()
    const site = await deps.sites.create({ slug: 'demo', name: 'Démo' })
    const a = await createDomain(deps, 'demo', { hostname: 'a.demo.ch', role: 'primary' })
    const b = await createDomain(deps, 'demo', { hostname: 'b.demo.ch' })
    const primary = await setPrimaryDomain(deps, site.id, b.domain.id)
    assert.equal(primary.hostname, 'b.demo.ch')
    assert.equal((await deps.domains.findById(a.domain.id))?.role, 'alias')
    assert.equal((await deps.domains.findPrimary(site.id))?.hostname, 'b.demo.ch')
  })
})
