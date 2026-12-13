import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import { generateToken } from '../src/cms/auth/token-service.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import type { BlueprintRequest } from '../src/cms/ai/blueprint.schema.js'

const BOOTSTRAP = 'rsk_ai_bootstrap_test_token_0123456789abcdef'

function blueprint(): BlueprintRequest {
  return {
    idempotencyKey: 'bp-demo-001',
    strategy: 'upsert',
    dryRun: false,
    blueprint: {
      site: { slug: 'ia-site', name: 'Site IA', status: 'published' },
      entityTypes: [
        { uid: 'categorie', displayName: 'Catégorie', singularName: 'catégorie', pluralName: 'catégories', fields: [{ name: 'nom', label: 'Nom', fieldType: 'string', required: true }] },
        { uid: 'auteur', displayName: 'Auteur', singularName: 'auteur', pluralName: 'auteurs', fields: [{ name: 'nom', label: 'Nom', fieldType: 'string', required: true }] },
        {
          uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles',
          fields: [
            { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
            { name: 'publie', label: 'Publié', fieldType: 'boolean' },
            { name: 'categorie', label: 'Catégorie', fieldType: 'relation', relationConfig: { targetEntityUid: 'categorie', cardinality: 'manyToOne', inverseField: 'articles' } },
            { name: 'auteur', label: 'Auteur', fieldType: 'relation', relationConfig: { targetEntityUid: 'auteur', cardinality: 'manyToOne', inverseField: 'articles' } },
          ],
        },
      ],
      cardTemplates: [
        { uid: 'card-cat', name: 'Cat', entityUid: 'categorie', defaultDepth: 1, slots: { header: [{ id: 'h', kind: 'field', path: 'nom', widget: 'title' }], children: [{ id: 'c', kind: 'nested_card', relationField: 'articles', cardTemplateUid: 'card-art', layout: 'grid', maxItems: 6 }] } },
        { uid: 'card-art', name: 'Art', entityUid: 'article', defaultDepth: 2, slots: { header: [{ id: 'h', kind: 'field', path: 'titre', widget: 'title' }], children: [{ id: 'c', kind: 'nested_card', relationField: 'auteur', cardTemplateUid: 'card-aut', layout: 'stack' }] } },
        { uid: 'card-aut', name: 'Aut', entityUid: 'auteur', defaultDepth: 3, slots: { header: [{ id: 'h', kind: 'field', path: 'nom', widget: 'title' }] } },
      ],
      views: [
        { uid: 'v-list', name: 'Liste', entityUid: 'article', cardTemplateUid: 'card-art', queryConfig: { status: 'published', sort: 'createdAt:desc', limit: 10 }, exposedFilters: [{ field: 'publie', type: 'boolean' }], displayMode: 'grid' },
        { uid: 'v-cats', name: 'Catégories', entityUid: 'categorie', cardTemplateUid: 'card-cat', displayMode: 'carousel' },
      ],
      pages: [
        { slug: 'accueil', path: '/', title: 'Accueil', status: 'published', blocks: [{ type: 'view', viewUid: 'v-list' }] },
        { slug: 'article', path: '/articles/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published' },
      ],
      seedDocuments: [
        { ref: 'cat1', entityUid: 'categorie', data: { nom: 'Patrimoine' }, status: 'published' },
        { ref: 'aut1', entityUid: 'auteur', data: { nom: 'Alice' }, status: 'published' },
        { ref: 'art1', entityUid: 'article', data: { titre: 'Petite Venise', publie: true }, relations: { categorie: '$cat1', auteur: '$aut1' }, status: 'published' },
      ],
      forms: [{ uid: 'contact', name: 'Contact', fields: [{ name: 'email', label: 'Email', type: 'email', required: true }], steps: [{ id: 'one', label: 'Coordonnées', fields: ['email'] }], contentMapping: { enabled: false }, accessPolicy: { submitRole: 'public' }, moderationEnabled: true }],
    },
  }
}

async function setup() {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const ai = createMemoryAiStores()
  const forms = createMemoryFormStore()
  const docStore = createMemoryDocStore()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const service = createDocumentService({ store: docStore, registry, tagCache: createMemoryTagCache(), aliases: pres.aliases })
  const generated = generateToken()
  await ai.tokens.create({ name: 'ia-test', scopes: ['ai:read', 'blueprint:apply', 'snapshot:rollback', 'content:read'] }, generated.prefix, generated.hash)
  const authorizer = createTokenAuthorizer({ tokens: ai.tokens, sites: stores.sites, bootstrapToken: BOOTSTRAP })
  const app = createApp({
    authorizer,
    documents: { sites: stores.sites, service },
    presentation: { sites: stores.sites, cards: pres.cards, views: pres.views, pages: pres.pages, registry },
    render: { sites: stores.sites, pages: pres.pages, aliases: pres.aliases, views: pres.views, cards: pres.cards, registry, documents: (s, u) => service.documents(s, u), service },
    ai: { sites: stores.sites, registry, cards: pres.cards, views: pres.views, pages: pres.pages, docStore, entities: stores.entities, fields: stores.fields, snapshots: ai.snapshots, audit: ai.audit, tagCache: createMemoryTagCache(), forms },
  })
  return { stores, pres, ai, registry, service, app, forms, token: generated.plaintext, schemaService }
}
export { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createTokenAuthorizer, generateToken, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, createMemoryAiStores, BlueprintRequest, BOOTSTRAP, blueprint, setup }
