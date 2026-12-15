import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { ApiError } from '../src/lib/errors.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import type { ActorContext } from '../src/cms/auth/authorizer.js'
import { applyTarget, compileSource, matchRedirect, normalizeRedirectPath, resolveChain, validateRedirectInput } from '../src/cms/seo/redirect-service.js'
import { buildRobots } from '../src/cms/seo/robots.js'
import { buildSeoMeta } from '../src/cms/seo/seo-meta.js'
import type { RedirectDef } from '../src/cms/seo/redirect-store.js'
import { buildSitemap } from '../src/cms/pages/sitemap-builder.js'
import type { Page } from '../src/cms/pages/page-repo.js'
import type { SiteDef } from '../src/cms/registry/registry.types.js'
import { createMemoryRateLimiter, createRateLimiterFromEnv, createRedisRateLimiter, RATE_PROFILES } from '../src/lib/rate-limit.js'
import { incCounter, renderPrometheus } from '../src/lib/metrics.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryRedirectStore } from './helpers/memory-redirect-store.js'

const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }
const SITE_INFO = { domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr', 'en'], slug: 'demo' }

function red(sourcePath: string, targetPath: string, statusCode = 301, isRegex = false): RedirectDef {
  return { id: `r-${sourcePath}`, siteId: 's1', sourcePath, targetPath, statusCode, isRegex, hitCount: 0, createdAt: new Date().toISOString() }
}

async function setup() {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const docStore = createMemoryDocStore()
  const events = createEventBus()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const redirects = createMemoryRedirectStore()
  const service = createDocumentService({ store: docStore, registry, tagCache: createMemoryTagCache(), events, redirects, siteResolver: (id) => stores.sites.findById(id) })
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr', 'en'], status: 'published' })
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
  ])
  await pres.pages.upsert(site.id, 'p1', { slug: 'hello', path: '/hello', title: 'Bonjour', status: 'published', locale: 'fr' })
  const app = createApp({
    health: { checkDb: async () => true, checkRedis: async () => false },
    seo: { sites: stores.sites, redirects },
    render: { sites: stores.sites, pages: pres.pages, aliases: pres.aliases, views: pres.views, cards: pres.cards, registry, redirects, documents: (s, u) => service.documents(s, u), service },
  })
  return { stores, pres, redirects, service, app, site }
}
export { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, applyTarget, compileSource, matchRedirect, normalizeRedirectPath, resolveChain, validateRedirectInput, buildRobots, buildSeoMeta, RedirectDef, buildSitemap, Page, SiteDef, createMemoryRateLimiter, createRateLimiterFromEnv, createRedisRateLimiter, RATE_PROFILES, incCounter, renderPrometheus, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, SITE_INFO, red, setup }
