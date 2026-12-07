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
import { validateDocumentData } from '../src/cms/registry/zod-compiler.js'
import { buildSearchText } from '../src/cms/documents/search-indexer.js'
import { exportBlueprintComponents, applyBlueprintComponents } from '../src/cms/ai/blueprint-components.js'
import { dataComponentNodes } from '../src/cms/expo/sdui-blocks.js'
import type { ComponentDef } from '../src/cms/registry/component.types.js'
import type { ActorContext } from '../src/cms/auth/authorizer.js'
import type { EntityTypeDef } from '../src/cms/registry/registry.types.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryComponentStore } from './helpers/memory-component-store.js'

const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }

const HERO: ComponentDef = {
  id: 'c1',
  siteId: 's1',
  uid: 'hero',
  displayName: 'Hero',
  description: null,
  fields: [{ name: 'titre', label: 'Titre', fieldType: 'string', required: true, validationRules: {}, uiHints: {}, position: 0 }],
  createdAt: '',
  updatedAt: '',
}

const PAGE_ENTITY = {
  id: 'e1',
  siteId: 's1',
  uid: 'page',
  displayName: 'Page',
  singularName: 'page',
  pluralName: 'pages',
  kind: 'collection',
  icon: 'layers',
  description: null,
  slugField: 'titre',
  hasGeo: false,
  draftAndPublish: true,
  i18nEnabled: false,
  defaultCardUid: null,
  config: {},
  version: 1,
  fields: [
    { id: 'f1', entityTypeId: 'e1', name: 'titre', label: 'Titre', fieldType: 'string', required: true, uniqueValue: false, indexed: false, searchable: true, localized: false, defaultValue: null, validationRules: {}, relationConfig: null, uiHints: {}, position: 0 },
    { id: 'f2', entityTypeId: 'e1', name: 'contenu', label: 'Blocs', fieldType: 'blocks', required: false, uniqueValue: false, indexed: false, searchable: true, localized: false, defaultValue: null, validationRules: {}, relationConfig: null, uiHints: {}, position: 1 },
  ],
} as unknown as EntityTypeDef
export { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, validateDocumentData, buildSearchText, exportBlueprintComponents, applyBlueprintComponents, dataComponentNodes, ComponentDef, ActorContext, EntityTypeDef, createMemoryStores, createMemoryDocStore, createMemoryComponentStore, ACTOR, HERO, PAGE_ENTITY }
