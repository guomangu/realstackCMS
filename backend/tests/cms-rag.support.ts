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
import { mockEmbed, createEmbedder, isEmbeddingEnabled } from '../src/cms/ai/embeddings.js'
import { hybridSearch, rrfScore, type HybridHit } from '../src/cms/ai/hybrid-search.js'
import { diffBlueprints } from '../src/cms/ai/blueprint-diff.js'
import type { Blueprint } from '../src/cms/ai/blueprint.schema.js'
import { callMcpTool } from '../src/mcp/cms-mcp-tools.js'
import type { McpDeps } from '../src/mcp/cms-mcp-handler.js'
import type { Authorizer } from '../src/cms/auth/authorizer.js'
import type { ActorContext } from '../src/cms/auth/authorizer.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryEmbeddingStore } from './helpers/memory-embedding-store.js'

const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }
const DIM = 64

function cosine(a: number[], b: number[]): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return dot / ((Math.sqrt(na) || 1) * (Math.sqrt(nb) || 1))
}

async function setup() {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const ai = createMemoryAiStores()
  const docStore = createMemoryDocStore()
  const tagCache = createMemoryTagCache()
  const events = createEventBus()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const service = createDocumentService({ store: docStore, registry, tagCache, events })
  const embeddings = createMemoryEmbeddingStore()
  const embedder = createEmbedder({ EMBEDDING_PROVIDER: 'mock', EMBEDDING_DIM: String(DIM) })
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example.com', defaultLocale: 'fr', locales: ['fr'] })
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
    { name: 'secret', label: 'Secret', fieldType: 'string' },
  ])
  const api = service.documents(site.id, 'article')
  const docA = await api.create({ data: { titre: 'Visite du château de Chambord', secret: 'secret-a' }, status: 'published', slug: 'a' }, ACTOR)
  const docB = await api.create({ data: { titre: 'Jardins botaniques de Villandry', secret: 'secret-b' }, status: 'published', slug: 'b' }, ACTOR)
  await api.create({ data: { titre: 'Brouillon château interne', secret: 'secret-c' }, status: 'draft', slug: 'c' }, ACTOR)
  await embeddings.upsertChunk({ siteId: site.id, docRowId: docA.id, entityUid: 'article', chunk: 'visite château chambord', embedding: mockEmbed('visite château chambord', DIM) })
  await embeddings.upsertChunk({ siteId: site.id, docRowId: docB.id, entityUid: 'article', chunk: 'château médiéval fort', embedding: mockEmbed('château médiéval fort', DIM) })
  const rbacAuthorizer: Authorizer = {
    authorize: async (c, scope) => {
      if (c.req.header('authorization') !== 'Bearer ok') throw new ApiError(401, 'UNAUTHORIZED', 'Token requis.')
      if (scope !== 'content:read') throw new ApiError(403, 'FORBIDDEN', 'Scope insuffisant.')
      return { type: 'user', id: 'u1', scopes: ['content:read'], fieldRules: { deny: ['secret'] } }
    },
  }
  const app = createApp({ authorizer: rbacAuthorizer, search: { sites: stores.sites, service, embeddings, embedder } })
  const mcpDeps: McpDeps = {
    sites: stores.sites, registry, cards: pres.cards, views: pres.views, pages: pres.pages,
    docStore, entities: stores.entities, fields: stores.fields, snapshots: ai.snapshots, audit: ai.audit, tagCache, embeddings, embedder,
  }
  return { stores, pres, service, app, site, docA, docB, embeddings, embedder, mcpDeps }
}
export { assert, describe, it, createApp, ApiError, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, mockEmbed, createEmbedder, isEmbeddingEnabled, hybridSearch, rrfScore, HybridHit, diffBlueprints, Blueprint, callMcpTool, McpDeps, Authorizer, ActorContext, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, createMemoryEmbeddingStore, ACTOR, DIM, cosine, setup }
