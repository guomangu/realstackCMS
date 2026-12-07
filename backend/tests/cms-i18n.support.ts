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
import { enabledLocalesOf, isLocaleEnabled, localeFallbackChain, localePrefixPath, resolveRequestLocale, splitLocalePrefix } from '../src/cms/i18n/locale-service.js'
import { buildTranslatedData, translateDocumentDraft } from '../src/cms/i18n/translate-service.js'
import { callMcpTool } from '../src/mcp/cms-mcp-tools.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'

const SITE = { defaultLocale: 'fr', locales: ['fr', 'en', 'fr-CH'], localeFallback: { 'fr-CH': 'fr' } }
const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }

async function setup() {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const ai = createMemoryAiStores()
  const docStore = createMemoryDocStore()
  const events = createEventBus()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const tagCache = createMemoryTagCache()
  const service = createDocumentService({ store: docStore, registry, tagCache, events, siteResolver: (id) => stores.sites.findById(id) })
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo', ...SITE })
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true, localized: true },
    { name: 'sku', label: 'SKU', fieldType: 'string' },
  ])
  await pres.pages.upsert(site.id, 'p-fr', { slug: 'hello', path: '/hello', title: 'Bonjour', status: 'published', locale: 'fr' })
  await pres.pages.upsert(site.id, 'p-en', { slug: 'hello', path: '/hello', title: 'Hello', status: 'published', locale: 'en' })
  const app = createApp({
    documents: { sites: stores.sites, service },
    render: { sites: stores.sites, pages: pres.pages, aliases: pres.aliases, views: pres.views, cards: pres.cards, registry, documents: (s, u) => service.documents(s, u), service },
  })
  return { stores, pres, ai, docStore, registry, schemaService, service, app, events, site }
}
export { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, enabledLocalesOf, isLocaleEnabled, localeFallbackChain, localePrefixPath, resolveRequestLocale, splitLocalePrefix, buildTranslatedData, translateDocumentDraft, callMcpTool, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, SITE, ACTOR, setup }
