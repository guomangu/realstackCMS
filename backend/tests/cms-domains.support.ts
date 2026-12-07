import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { normalizeHostname, normalizeHostnameSafe } from '../src/cms/domains/domain.types.js'
import { createDomain, setPrimaryDomain, verifyDomainNow } from '../src/cms/domains/domain-service.js'
import { verifyDomainOwnership, type DnsResolver } from '../src/cms/domains/domain-verifier.js'
import type { DomainDef } from '../src/cms/domains/domain.types.js'
import { createMemoryDomainStore } from './helpers/memory-domain-store.js'
import { ApiError } from '../src/lib/errors.js'
import { createMemoryStores } from './helpers/memory-stores.js'

const fakeResolver = (opts: { txt?: string[][]; cname?: string[]; a?: string[] }): DnsResolver => ({
  resolveTxt: async () => opts.txt ?? [],
  resolveCname: async () => opts.cname ?? [],
  resolve4: async () => opts.a ?? [],
})

function depsWith(overrides: { resolver?: DnsResolver; cnameTarget?: string } = {}) {
  const sites = createMemoryStores().sites
  const domains = createMemoryDomainStore()
  const tagCache = createMemoryTagCache()
  return { sites, domains, tagCache, resolver: overrides.resolver, cnameTarget: overrides.cnameTarget }
}
export { assert, describe, it, createApp, createMemoryTagCache, normalizeHostname, normalizeHostnameSafe, createDomain, setPrimaryDomain, verifyDomainNow, verifyDomainOwnership, DnsResolver, DomainDef, createMemoryDomainStore, ApiError, createMemoryStores, fakeResolver, depsWith }
