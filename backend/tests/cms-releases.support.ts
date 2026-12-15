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
import { publishRelease, rollbackRelease, snapshotOfDoc } from '../src/cms/releases/release-service.js'
import type { ActorContext } from '../src/cms/auth/authorizer.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryReleaseStore } from './helpers/memory-release-store.js'
import type { Authorizer } from '../src/cms/auth/authorizer.js'
import type { ReleasesDeps } from '../src/routes/cms-releases-helpers.js'

const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }

async function setup(authorizer?: Authorizer, pageReleases?: ReleasesDeps['pageReleases']) {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const docStore = createMemoryDocStore()
  const events = createEventBus()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const releases = createMemoryReleaseStore()
  const tagCache = createMemoryTagCache()
  const service = createDocumentService({ store: docStore, registry, tagCache, events, releases, siteResolver: (id) => stores.sites.findById(id) })
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr', 'en'], status: 'published' })
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
  ])
  await pres.pages.upsert(site.id, 'p2', { slug: 'article', path: '/article/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published', locale: 'fr' })
  const docA = await service.documents(site.id, 'article').create({ data: { titre: 'Version A' }, status: 'published', slug: 'a' }, ACTOR)
  const docB = await service.documents(site.id, 'article').create({ data: { titre: 'Version B' }, status: 'published', slug: 'b' }, ACTOR)
  // brouillons candidats à la release
  await service.documents(site.id, 'article').update(docA.id, { data: { titre: 'Version A v2' } }, ACTOR)
  await service.documents(site.id, 'article').update(docB.id, { data: { titre: 'Version B v2' } }, ACTOR)
  const enqueued: { queue: string; name: string; payload: unknown }[] = []
  const renderBase = { sites: stores.sites, pages: pres.pages, aliases: pres.aliases, views: pres.views, cards: pres.cards, registry, redirects: undefined, documents: (s: string, u: string) => service.documents(s, u), service }
  const app = createApp({
    releases: { sites: stores.sites, releases, docStore, tagCache, events, authorizer, pageReleases, enqueue: async (q, n, p) => void enqueued.push({ queue: q, name: n, payload: p }) },
    render: { ...renderBase, previewToken: 'tok' },
  })
  return { stores, docStore, releases, service, app, site, docA, docB, enqueued, schemaService, renderBase }
}
export { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, publishRelease, rollbackRelease, snapshotOfDoc, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryReleaseStore, ACTOR, setup }
