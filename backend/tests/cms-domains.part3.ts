import { assert, describe, it, createApp, createMemoryTagCache, normalizeHostname, normalizeHostnameSafe, createDomain, setPrimaryDomain, verifyDomainNow, verifyDomainOwnership, DnsResolver, DomainDef, createMemoryDomainStore, ApiError, createMemoryStores, fakeResolver, depsWith } from './cms-domains.support.js'
describe('verifyDomainOwnership (unitaire)', () => {
  const domain = { verificationToken: 'tok123' } as DomainDef
  it('ok si TXT contient le jeton et CNAME pointe la cible', async () => {
    const res = await verifyDomainOwnership({ ...domain, hostname: 'x.ch' }, {
      resolver: fakeResolver({ txt: [['prefix', 'tok123']], cname: ['target.example.'] }),
      cnameTarget: 'target.example',
    })
    assert.equal(res.ok, true)
  })
  it('échoue si TXT absent ou CNAME ailleurs', async () => {
    assert.equal((await verifyDomainOwnership({ ...domain, hostname: 'x.ch' }, { resolver: fakeResolver({}) })).ok, false)
    assert.equal(
      (await verifyDomainOwnership({ ...domain, hostname: 'x.ch' }, {
        resolver: fakeResolver({ txt: [['tok123']], cname: ['autre.example.'] }),
        cnameTarget: 'target.example',
      })).ok,
      false
    )
  })
})
