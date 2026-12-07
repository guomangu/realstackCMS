import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import { toSdui, type SduiNode } from '../src/cms/expo/sdui-serializer.js'
import { rsSourceOf } from '../src/cms/expo/sdui-blocks.js'
import type { RenderedPage } from '../src/cms/pages/page-renderer.js'
import { ApiError } from '../src/lib/errors.js'
import type { ActorContext, Authorizer } from '../src/cms/auth/authorizer.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'

const ACTOR: ActorContext = { type: 'ai', id: 'mcp', scopes: ['*'] }

function collectSources(node: SduiNode, acc: string[] = []): string[] {
  const src = node.props['data-rs-source']
  if (typeof src === 'string') acc.push(src)
  for (const child of node.children ?? []) collectSources(child, acc)
  return acc
}

function fakeRendered(): RenderedPage {
  return {
    site: { slug: 'demo', name: 'Démo' },
    path: '/article/a',
    page: { uid: 'p', slug: 'article', path: '/article/:slug', title: 'Article', pageKind: 'entity_detail', boundEntityUid: 'article', status: 'published', locale: 'fr', blocks: [{ type: 'entity_detail', entityUid: 'article' }] },
    entity: { id: 'doc-1', documentId: 'doc-1', entityUid: 'article', slug: 'a', locale: 'fr', status: 'published', data: { titre: 'Château', contenu: { type: 'doc', version: 1, nodes: [{ type: 'paragraph', children: [{ type: 'text', text: 'Hello' }] }] } }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' },
    routeParams: { slug: 'a' },
    views: [],
    viewsData: {},
    cardTemplates: [],
    seo: { title: 'A' },
    etag: '"e1"',
  } as unknown as RenderedPage
}
export { assert, describe, it, createApp, createSchemaLoader, createSchemaService, createSchemaRegistry, createDocumentService, createMemoryTagCache, createEventBus, toSdui, SduiNode, rsSourceOf, RenderedPage, ApiError, ActorContext, Authorizer, createMemoryStores, createMemoryDocStore, createMemoryPresentationStores, ACTOR, collectSources, fakeRendered }
