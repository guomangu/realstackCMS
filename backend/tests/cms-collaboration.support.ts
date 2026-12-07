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
import { assertTransition, canTransition, scopeForTransition } from '../src/cms/collaboration/workflow.js'
import { clampLockTtl } from '../src/cms/collaboration/lock-store.js'
import { diffData } from '../src/cms/collaboration/revision-diff.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryLockStore } from './helpers/memory-lock-store.js'

const ACTOR: ActorContext = { type: 'user', id: 'u1', scopes: ['*'] }

async function setup() {
  const stores = createMemoryStores()
  const docStore = createMemoryDocStore()
  const events = createEventBus()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const service = createDocumentService({ store: docStore, registry, tagCache: createMemoryTagCache(), events })
  const locks = createMemoryLockStore()
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo' })
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
    { name: 'sku', label: 'SKU', fieldType: 'string' },
  ])
  const app = createApp({
    documents: { sites: stores.sites, service },
    collaboration: { sites: stores.sites, service, docStore, locks, events },
  })
  return { stores, docStore, events, service, locks, site, app }
}
export { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, ActorContext, assertTransition, canTransition, scopeForTransition, clampLockTtl, diffData, createMemoryStores, createMemoryDocStore, createMemoryLockStore, ACTOR, setup }
