import { serve } from '@hono/node-server'
import { createApp } from './app.js'
import { createCmsContext } from './cms/cms-context.js'
import { loadEnabledPlugins, subscribePluginEvents } from './cms/plugins/plugin-registry.js'
import { dispatchEvent } from './cms/webhooks/webhook-service.js'
import { createDocumentService } from './cms/documents/document-service.js'
import { createTokenAuthorizer } from './cms/auth/rbac-middleware.js'
import { enqueueCmsJob } from './lib/queue.js'
import { closeDb } from './db/client.js'
import { runMigrations } from './db/migrate.js'
import { parsePort } from './lib/env.js'
import { closeQueues } from './lib/queue.js'

const port = parsePort(process.env.API_PORT, 3000)

const applied = await runMigrations()
if (applied.length > 0) {
  console.log(`🗄️  Migrations appliquées : ${applied.join(', ')}`)
}

const cms = createCmsContext()
const plugins = await loadEnabledPlugins(process.env.ENABLED_PLUGINS, { cms })
subscribePluginEvents(cms.events, plugins)
cms.events.on('*', (event) => {
  void dispatchEvent({ webhooks: cms.webhooks, enqueue: enqueueCmsJob }, event).catch((error) =>
    console.error('[webhooks] dispatch:', error)
  )
})
const SCHEDULED_QUEUE = 'cms-scheduled-publish'
const documents = createDocumentService({
  store: cms.docStore,
  registry: cms.registry,
  tagCache: cms.tagCache,
  aliases: cms.aliases,
  events: cms.events,
  enqueueScheduledPublish: async (docId, at) => {
    await enqueueCmsJob(SCHEDULED_QUEUE, 'publish', { docId, action: 'publish' }, { jobId: `sched-${docId}-publish`, delay: Math.max(at.getTime() - Date.now(), 0) })
  },
  enqueueScheduledTransition: async (docId, at, action) => {
    await enqueueCmsJob(SCHEDULED_QUEUE, action, { docId, action }, { jobId: `sched-${docId}-${action}`, delay: Math.max(at.getTime() - Date.now(), 0) })
  },
})
const cmsFull = { ...cms, documents }
const authorizer = process.env.CMS_BOOTSTRAP_ADMIN_TOKEN
  ? createTokenAuthorizer({ tokens: cms.tokens, bootstrapToken: process.env.CMS_BOOTSTRAP_ADMIN_TOKEN })
  : cms.authorizer
const app = createApp({
  cms: cmsFull,
  plugins,
  authorizer,
  tokens: { tokens: cms.tokens },
  media: {
    sites: cms.sites,
    media: cms.media,
    enqueueProcess: async (mediaId) => {
      await enqueueCmsJob('cms-media-process', 'process', { mediaId }, { jobId: `media-${mediaId}` })
    },
  },
  domainResolver: { domains: cms.domains },
  internalTls: { domains: cms.domains, secret: process.env.CMS_INTERNAL_SECRET || undefined },
  adminDomains: { sites: cms.sites, domains: cms.domains, tagCache: cms.tagCache, cnameTarget: process.env.CMS_PUBLIC_CNAME_TARGET || undefined },
  adminSites: { sites: cms.sites },
  adminSchema: { sites: cms.sites, service: cms.schemaService, events: cms.events },
  documents: { sites: cms.sites, service: documents },
  adminWebhooks: { sites: cms.sites, webhooks: cms.webhooks, enqueue: enqueueCmsJob },
  presentation: { sites: cms.sites, cards: cms.cards, views: cms.views, pages: cms.pages, registry: cms.registry },
  render: {
    sites: cms.sites,
    pages: cms.pages,
    aliases: cms.aliases,
    views: cms.views,
    cards: cms.cards,
    registry: cms.registry,
    documents: (siteId, entityUid) => cms.documents.documents(siteId, entityUid),
    service: cms.documents,
  },
  ai: {
    sites: cms.sites,
    registry: cms.registry,
    cards: cms.cards,
    views: cms.views,
    pages: cms.pages,
    docStore: cms.docStore,
    entities: cms.entities,
    fields: cms.fields,
    snapshots: cms.snapshots,
    audit: cms.audit,
    tagCache: cms.tagCache,
    domains: cms.domains,
  },
})
const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`🚀 API Hono prête sur http://localhost:${info.port}`)
})

let shuttingDown = false
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`\n🛑 ${signal} reçu : arrêt propre de l'API…`)

  const guardrail = setTimeout(() => process.exit(1), 10_000)
  guardrail.unref()

  try {
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await closeQueues()
    await closeDb()
    process.exit(0)
  } catch (error) {
    console.error('❌ Erreur lors de l’arrêt propre :', error)
    process.exit(1)
  }
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => void shutdown(signal))
}
