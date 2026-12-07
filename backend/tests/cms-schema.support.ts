import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { validateDocumentData } from '../src/cms/registry/zod-compiler.js'
import { UID_REGEX } from '../src/cms/registry/registry.types.js'
import { createMemoryStores } from './helpers/memory-stores.js'

function setup() {
  const stores = createMemoryStores()
  const loader = createSchemaLoader(stores.sites, stores.entities)
  const registry = createSchemaRegistry({ load: loader })
  const service = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const app = createApp({
    adminSites: { sites: stores.sites },
    adminSchema: { sites: stores.sites, service },
  })
  return { stores, registry, service, app }
}
export { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, validateDocumentData, UID_REGEX, createMemoryStores, setup }
