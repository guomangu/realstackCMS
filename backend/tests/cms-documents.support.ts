import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { clampLimit, parseSort } from '../src/cms/documents/sort-pagination.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import type { ActorContext, DocumentEnvelope } from '../src/cms/documents/document.types.js'

const actor: ActorContext = { type: 'user', id: 'tester', scopes: ['*'] }

async function setup() {
  const stores = createMemoryStores()
  const docStore = createMemoryDocStore()
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
  const service0 = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const tagCache = createMemoryTagCache()
  const service = createDocumentService({ store: docStore, registry, tagCache })
  const app = createApp({ documents: { sites: stores.sites, service } })

  const site = await stores.sites.create({ slug: 'demo', name: 'Démo' })
  await service0.createEntity(site.id, { uid: 'categorie', displayName: 'Catégorie', singularName: 'catégorie', pluralName: 'catégories' }, [
    { name: 'nom', label: 'Nom', fieldType: 'string', required: true },
  ])
  await service0.createEntity(site.id, { uid: 'auteur', displayName: 'Auteur', singularName: 'auteur', pluralName: 'auteurs' }, [
    { name: 'nom', label: 'Nom', fieldType: 'string', required: true },
  ])
  await service0.createEntity(site.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
    { name: 'titre', label: 'Titre', fieldType: 'string', required: true },
    { name: 'publie', label: 'Publié', fieldType: 'boolean' },
    { name: 'prix', label: 'Prix', fieldType: 'number' },
    { name: 'lieu', label: 'Lieu', fieldType: 'geo_point' },
  ])
  await service0.addField(site.id, 'article', { name: 'categorie', label: 'Catégorie', fieldType: 'relation', relationConfig: { targetEntityUid: 'categorie', cardinality: 'manyToOne', inverseField: 'articles' } })
  await service0.addField(site.id, 'article', { name: 'auteur', label: 'Auteur', fieldType: 'relation', relationConfig: { targetEntityUid: 'auteur', cardinality: 'manyToOne', inverseField: 'articles' } })
  // entit\u00e9s cycliques a <-> b pour le test anti-cycle
  await service0.createEntity(site.id, { uid: 'a', displayName: 'A', singularName: 'a', pluralName: 'as' }, [{ name: 'nom', label: 'Nom', fieldType: 'string' }])
  await service0.createEntity(site.id, { uid: 'b', displayName: 'B', singularName: 'b', pluralName: 'bs' }, [{ name: 'nom', label: 'Nom', fieldType: 'string' }])
  await service0.addField(site.id, 'a', { name: 'b', label: 'B', fieldType: 'relation', relationConfig: { targetEntityUid: 'b', cardinality: 'manyToMany', inverseField: 'a' } })
  return { stores, docStore, registry, service, app, site }
}

async function seedArticles(service: ReturnType<typeof createDocumentService>, siteId: string) {
  const docs = service.documents(siteId, 'article')
  const cat = await service.documents(siteId, 'categorie').create({ data: { nom: 'Patrimoine' } }, actor)
  const cat2 = await service.documents(siteId, 'categorie').create({ data: { nom: 'Culture' } }, actor)
  const auteur = await service.documents(siteId, 'auteur').create({ data: { nom: 'Alice Martin' } }, actor)
  const a1 = await docs.create(
    { data: { titre: 'Petite Venise', publie: true, prix: 10, lieu: { lat: 48.0742, lng: 7.3585, label: 'Colmar' } }, relations: { categorie: cat.id, auteur: auteur.id } },
    actor
  )
  const a2 = await docs.create(
    { data: { titre: 'Vignoble', publie: false, prix: 25, lieu: { lat: 48.2, lng: 7.5 } }, relations: { categorie: cat2.id, auteur: auteur.id } },
    actor
  )
  await docs.publish(a1.id, {}, actor)
  await docs.publish(a2.id, {}, actor)
  return { cat, cat2, auteur, a1, a2 }
}
export { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, clampLimit, parseSort, createMemoryStores, createMemoryDocStore, ActorContext, DocumentEnvelope, actor, setup, seedArticles }
