import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import type { ActorContext } from '../src/cms/auth/authorizer.js'
import { renderNotFoundHtml, renderPageHtml } from '../src/cms/pages/ssr-html.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryRedirectStore } from './helpers/memory-redirect-store.js'

const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }

async function setup() {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const docStore = createMemoryDocStore()
  const events = createEventBus()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const redirects = createMemoryRedirectStore()
  const tagCache = createMemoryTagCache()
  const service = createDocumentService({ store: docStore, registry, tagCache, events, redirects, siteResolver: (id) => stores.sites.findById(id) })
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr', 'en'], status: 'published' })
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
  ])
  await pres.pages.upsert(site.id, 'p1', { slug: 'hello', path: '/hello', title: 'Bonjour', status: 'published', locale: 'fr' })
  await pres.pages.upsert(site.id, 'p-en', { slug: 'hello', path: '/hello', title: 'Hello', status: 'published', locale: 'en' })
  await pres.pages.upsert(site.id, 'p2', { slug: 'article', path: '/article/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published', locale: 'fr' })
  await service.documents(site.id, 'article').create({ data: { titre: 'Bonjour le monde' }, locale: 'fr', status: 'published', slug: 'bonjour' }, ACTOR)
  const renderBase = { sites: stores.sites, pages: pres.pages, aliases: pres.aliases, views: pres.views, cards: pres.cards, registry, redirects, documents: (s: string, u: string) => service.documents(s, u), service }
  const app = createApp({ ssr: { ...renderBase, tagCache }, render: renderBase })
  return { stores, pres, redirects, tagCache, service, app, site, renderBase }
}
export { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, renderNotFoundHtml, renderPageHtml, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryRedirectStore, ACTOR, setup }
