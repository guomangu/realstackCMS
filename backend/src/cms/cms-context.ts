import { allowAllAuthorizer, type Authorizer } from './auth/authorizer.js'
import { createDrizzleEntityStore } from './admin/entity-store.drizzle.js'
import { createDrizzleFieldStore } from './admin/field-store.drizzle.js'
import { createSchemaLoader } from './admin/schema-loader.js'
import { createSchemaService, type SchemaService } from './admin/schema-service.js'
import { createDrizzleSiteStore } from './admin/site-store.drizzle.js'
import type { EntityStore, FieldStore } from './admin/entity-store.types.js'
import type { SiteStore } from './admin/site-store.js'
import { createTagCache, type TagCache } from './cache/tag-cache.js'
import { createDocumentService } from './documents/document-service.js'
import type { DocumentServiceDeps } from './documents/document-service.js'
import { createDrizzleDocumentStore } from './documents/document-repo-factory.js'
import type { DocumentStore } from './documents/document-store.types.js'
import { createSchemaRegistry, type SchemaRegistry } from './registry/schema-registry.js'
import { createDrizzleCardStore } from './cards/card-repo.js'
import type { CardStore } from './cards/card-repo.js'
import { createDrizzleViewStore } from './views/view-repo.js'
import type { ViewStore } from './views/view-repo.js'
import { createDrizzlePageStore } from './pages/page-store.drizzle.js'
import { createDrizzleAliasStore } from './pages/alias-store.drizzle.js'
import type { AliasStore, PageStore } from './pages/page-repo.js'
import { createDrizzleTokenStore } from './auth/token-store.js'
import type { TokenStore } from './auth/token-store.js'
import { createDrizzleSnapshotStore } from './ai/snapshot-store.js'
import type { SnapshotStore } from './ai/snapshot-store.js'
import { createDrizzleAuditStore } from './auth/audit-service.js'
import type { AuditStore } from './auth/audit-service.js'
import { createDrizzleMediaStore } from './media/media-repo.js'
import { createDrizzleDomainStore } from './domains/domain-store.drizzle.js'
import type { DomainStore } from './domains/domain-store.js'
import { createEventBus, type EventBus } from './events/event-bus.js'
import { createDrizzleWebhookStore } from './webhooks/webhook-store.drizzle.js'
import type { WebhookStore } from './webhooks/webhook-store.js'
import type { MediaStore } from './media/media-repo.js'

/** Contexte CMS complet, avec injections possibles pour les tests. */
export interface CmsContext {
  sites: SiteStore
  entities: EntityStore
  fields: FieldStore
  registry: SchemaRegistry
  schemaService: SchemaService
  docStore: DocumentStore
  documents: ReturnType<typeof createDocumentService>
  tagCache: TagCache
  authorizer: Authorizer
  cards: CardStore
  views: ViewStore
  pages: PageStore
  aliases: AliasStore
  tokens: TokenStore
  snapshots: SnapshotStore
  audit: AuditStore
  media: MediaStore
  domains: DomainStore
  events: EventBus
  webhooks: WebhookStore
}

/** Construit le contexte CMS par d\u00e9faut (Drizzle/Postgres) avec surcharges de test possibles. */
export function createCmsContext(overrides: Partial<CmsContext> = {}): CmsContext {
  const sites = overrides.sites ?? createDrizzleSiteStore()
  const entities = overrides.entities ?? createDrizzleEntityStore()
  const fields = overrides.fields ?? createDrizzleFieldStore()
  const registry = overrides.registry ?? createSchemaRegistry({ load: createSchemaLoader(sites, entities) })
  const schemaService = overrides.schemaService ?? createSchemaService({ entities, fields, registry })
  const docStore = overrides.docStore ?? createDrizzleDocumentStore()
  const tagCache = overrides.tagCache ?? createTagCache()
  const cards = overrides.cards ?? createDrizzleCardStore()
  const views = overrides.views ?? createDrizzleViewStore()
  const pages = overrides.pages ?? createDrizzlePageStore()
  const aliases = overrides.aliases ?? createDrizzleAliasStore()
  const tokens = overrides.tokens ?? createDrizzleTokenStore()
  const snapshots = overrides.snapshots ?? createDrizzleSnapshotStore()
  const audit = overrides.audit ?? createDrizzleAuditStore()
  const media = overrides.media ?? createDrizzleMediaStore()
  const domains = overrides.domains ?? createDrizzleDomainStore()
  const events = overrides.events ?? createEventBus()
  const webhooks = overrides.webhooks ?? createDrizzleWebhookStore()
  const documentDeps: DocumentServiceDeps = { store: docStore, registry, tagCache, aliases, events }
  return {
    sites,
    entities,
    fields,
    registry,
    schemaService,
    docStore,
    documents: overrides.documents ?? createDocumentService(documentDeps),
    tagCache,
    authorizer: overrides.authorizer ?? allowAllAuthorizer,
    cards,
    views,
    pages,
    aliases,
    tokens,
    snapshots,
    audit,
    media,
    domains,
    events,
    webhooks,
  }
}
