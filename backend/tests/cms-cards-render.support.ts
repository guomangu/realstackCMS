import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { validateCardTemplate } from '../src/cms/cards/card-validator.js'
import { extractPopulateFromCard } from '../src/cms/cards/card-populate.js'
import { executeView } from '../src/cms/views/view-executor.js'
import { matchPath } from '../src/cms/pages/route-matcher.js'
import { resolvePath } from '../src/cms/pages/page-renderer.js'
import { buildSitemap } from '../src/cms/pages/sitemap-builder.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import type { ActorContext, DocumentEnvelope } from '../src/cms/documents/document.types.js'
import type { CardTemplate } from '../src/cms/cards/card.types.js'

const actor: ActorContext = { type: 'user', id: 'tester', scopes: ['*'] }

async function setup() {
  const stores = createMemoryStores()
  const pres = createMemoryPresentationStores()
  const docStore = createMemoryDocStore()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const service = createDocumentService({ store: docStore, registry, tagCache: createMemoryTagCache(), aliases: pres.aliases })
  const site = await stores.sites.create({ slug: 'demo', name: 'Démo', domain: 'demo.example' })
  await schemaService.createEntity(site.id, { uid: 'categorie', displayName: 'Catégorie', singularName: 'catégorie', pluralName: 'catégories' }, [
    { name: 'nom', label: 'Nom', fieldType: 'string', required: true },
  ])
  await schemaService.createEntity(site.id, { uid: 'auteur', displayName: 'Auteur', singularName: 'auteur', pluralName: 'auteurs' }, [
    { name: 'nom', label: 'Nom', fieldType: 'string', required: true },
  ])
  await schemaService.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
    { name: 'publie', label: 'Publié', fieldType: 'boolean' },
  ])
  await schemaService.addField(site.id, 'article', { name: 'categorie', label: 'Catégorie', fieldType: 'relation', relationConfig: { targetEntityUid: 'categorie', cardinality: 'manyToOne', inverseField: 'articles' } })
  await schemaService.addField(site.id, 'article', { name: 'auteur', label: 'Auteur', fieldType: 'relation', relationConfig: { targetEntityUid: 'auteur', cardinality: 'manyToOne', inverseField: 'articles' } })
  await schemaService.addField(site.id, 'categorie', { name: 'equipe', label: 'Équipe', fieldType: 'relation', relationConfig: { targetEntityUid: 'auteur', cardinality: 'manyToMany' } })
  const app = createApp({
    documents: { sites: stores.sites, service },
    presentation: { sites: stores.sites, cards: pres.cards, views: pres.views, pages: pres.pages, registry },
    render: {
      sites: stores.sites,
      pages: pres.pages,
      aliases: pres.aliases,
      views: pres.views,
      cards: pres.cards,
      registry,
      documents: (sid, uid) => service.documents(sid, uid),
      service,
    },
  })
  return { stores, pres, registry, service, app, site }
}

const cardOf = (c: CardTemplate) => c

async function seedCards(pres: ReturnType<typeof createMemoryPresentationStores>, siteId: string) {
  const cat = await pres.cards.upsert(siteId, {
    uid: 'card-categorie', name: 'Carte catégorie', entityUid: 'categorie', defaultDepth: 1,
    slots: { header: [{ id: 'h1', kind: 'field', path: 'nom', widget: 'title' }], children: [{ id: 'c1', kind: 'nested_card', relationField: 'articles', cardTemplateUid: 'card-article', layout: 'grid', maxItems: 6 }] },
  })
  const art = await pres.cards.upsert(siteId, {
    uid: 'card-article', name: 'Carte article', entityUid: 'article', defaultDepth: 2,
    slots: { header: [{ id: 'h2', kind: 'field', path: 'titre', widget: 'title' }], children: [{ id: 'c2', kind: 'nested_card', relationField: 'auteur', cardTemplateUid: 'card-auteur', layout: 'stack' }] },
  })
  const auteur = await pres.cards.upsert(siteId, {
    uid: 'card-auteur', name: 'Carte auteur', entityUid: 'auteur', defaultDepth: 3,
    slots: { header: [{ id: 'h3', kind: 'field', path: 'nom', widget: 'title' }] },
  })
  // 4e niveau : auteur -> equipe (categorie) -> articles => profondeur 4 attendue en warning
  const auteur4 = await pres.cards.upsert(siteId, {
    uid: 'card-auteur-4', name: 'Carte auteur niveau 4', entityUid: 'auteur', defaultDepth: 3,
    slots: { children: [{ id: 'c4', kind: 'nested_card', relationField: 'equipe', cardTemplateUid: 'card-categorie', layout: 'stack' }] },
  })
  return { cat, art, auteur, auteur4 }
}
export { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, validateCardTemplate, extractPopulateFromCard, executeView, matchPath, resolvePath, buildSitemap, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, ActorContext, DocumentEnvelope, CardTemplate, actor, setup, cardOf, seedCards }
