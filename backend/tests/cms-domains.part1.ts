import { assert, describe, it, createApp, createMemoryTagCache, normalizeHostname, normalizeHostnameSafe, createDomain, setPrimaryDomain, verifyDomainNow, verifyDomainOwnership, DnsResolver, DomainDef, createMemoryDomainStore, ApiError, createMemoryStores, fakeResolver, depsWith } from './cms-domains.support.js'
describe('normalisation des hôtes', () => {
  it('minuscules, sans schéma/port/slash, domaine valide requis', () => {
    assert.equal(normalizeHostname(' HTTPS://WWW.MonSite.CH:443/chemin '), 'www.monsite.ch')
    assert.equal(normalizeHostnameSafe('pas un host!!'), null)
    assert.equal(normalizeHostnameSafe(undefined), null)
    assert.throws(() => normalizeHostname('localhost'), (e: unknown) => e instanceof ApiError && e.code === 'INVALID_HOSTNAME')
  })
})
