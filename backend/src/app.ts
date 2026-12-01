import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { checkDatabaseHealth } from './db/client.js'
import { parseCorsOrigins } from './lib/env.js'
import { registerErrorHandlers } from './lib/errors.js'
import { requestIdMiddleware } from './lib/request-id.js'
import { checkRedisHealth } from './lib/queue.js'
import { createHealthRouter, type HealthDeps } from './routes/health.js'
import { createAdminSitesRouter, type AdminSitesDeps } from './routes/cms-admin-sites.js'
import { createAdminSchemaRouter, type AdminSchemaDeps } from './routes/cms-admin-schema.js'
import { createCmsDocumentsRouter, type CmsDocumentsDeps } from './routes/cms-documents.js'
import { createAdminPresentationRouter, type PresentationDeps } from './routes/cms-admin-presentation.js'
import { createRenderRouter, type RenderRouterDeps } from './routes/cms-render.js'
import { createSsrRouter, type SsrRouterDeps } from './routes/cms-ssr.js'
import { createCmsAiRouter, type CmsAiDeps } from './routes/cms-ai.js'
import { createAdminTokensRouter, type AdminTokensDeps } from './routes/cms-admin-tokens.js'
import { createCmsMediaRouter, type CmsMediaDeps } from './routes/cms-media.js'
import { createAdminDomainsRouter, type AdminDomainsDeps } from './routes/cms-admin-domains.js'
import { createInternalTlsRouter, type InternalTlsDeps } from './routes/internal-tls.js'
import { createAdminWebhooksRouter, type AdminWebhooksDeps } from './routes/cms-admin-webhooks.js'
import { createRealtimeRouter, type RealtimeDeps } from './routes/cms-realtime.js'
import { createExpoRouter, type ExpoDeps } from './routes/cms-expo.js'
import { createAuthRouter, type AuthDeps } from './routes/cms-auth.js'
import { createCollaborationRouter, type CollaborationDeps } from './routes/cms-collaboration.js'
import { createI18nRouter, type I18nDeps } from './routes/cms-i18n.js'
import { createSeoRouter, type SeoDeps } from './routes/cms-seo.js'
import { createAdminComponentsRouter, type AdminComponentsDeps } from './routes/cms-admin-components.js'
import { createReleasesRouter } from './routes/cms-releases.js'
import { createSearchRouter, type SearchDeps } from './routes/cms-search.js'
import type { ReleasesDeps } from './routes/cms-releases-helpers.js'
import type { CmsContext } from './cms/cms-context.js'
import type { Authorizer } from './cms/auth/authorizer.js'
import { registerPluginRoutes } from './cms/plugins/plugin-registry.js'
import type { CmsPlugin } from './cms/plugins/plugin.types.js'
import { createPluginsRouter } from './routes/cms-plugins.js'
import { createDomainResolverMiddleware, siteOriginOf } from './cms/domains/domain-resolver.js'
import type { DomainStore } from './cms/domains/domain-store.js'

export interface AppDeps {
  health?: HealthDeps; corsOrigins?: string[]
  cms?: CmsContext
  plugins?: CmsPlugin[]
  domainResolver?: { domains: DomainStore }
  internalTls?: InternalTlsDeps
  adminDomains?: AdminDomainsDeps; adminWebhooks?: AdminWebhooksDeps
  realtime?: RealtimeDeps; expo?: ExpoDeps
  auth?: AuthDeps; collaboration?: CollaborationDeps
  i18n?: I18nDeps
  seo?: SeoDeps
  adminComponents?: AdminComponentsDeps
  releases?: ReleasesDeps
  search?: SearchDeps
  adminSites?: AdminSitesDeps; adminSchema?: AdminSchemaDeps
  documents?: CmsDocumentsDeps
  presentation?: PresentationDeps
  render?: RenderRouterDeps; ssr?: SsrRouterDeps
  ai?: CmsAiDeps
  tokens?: AdminTokensDeps; media?: CmsMediaDeps
  authorizer?: Authorizer
}
/** App Hono : sécurité, résolution de domaine (Host), CORS dynamique, routes cœur CMS, plugins. */
export function createApp(deps: AppDeps = {}): Hono {
  const app = new Hono()
  const allowedOrigins = deps.corsOrigins ?? parseCorsOrigins(process.env.CORS_ORIGINS)
  app.use('*', secureHeaders(), requestIdMiddleware()); if (deps.domainResolver) app.use('*', createDomainResolverMiddleware(deps.domainResolver))
  app.use('*', cors({
    origin: (origin, c) => (!origin ? null : allowedOrigins.includes('*') || allowedOrigins.includes(origin) || origin === siteOriginOf(c) ? origin : null),
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Site-Slug', 'Idempotency-Key'],
    // Cookies de session cross-origin (Studio sur un domaine, API sur api.*) :
    // le navigateur exige Access-Control-Allow-Credentials: true avec credentials: 'include'.
    credentials: true,
  }))
  app.get('/', (c) => c.json({ name: 'universal-stack-api', status: 'running', health: '/health', studio: '/studio', ...(deps.plugins?.length ? { plugins: deps.plugins.map((p) => p.name) } : {}) }))
  app.route('/', createHealthRouter(deps.health ?? { checkDb: checkDatabaseHealth, checkRedis: checkRedisHealth }))
  const authorizer = deps.authorizer ?? deps.cms?.authorizer
  if (deps.adminSites) app.route('/', createAdminSitesRouter({ authorizer, ...deps.adminSites }))
  if (deps.adminSchema) app.route('/', createAdminSchemaRouter({ authorizer, ...deps.adminSchema }))
  // AVANT le routeur documents : sinon `/api/v1/cms/:siteSlug/:entityUid` capture
  // `/api/v1/cms/:siteSlug/media` et répond ENTITY_TYPE_NOT_FOUND (404).
  if (deps.media) app.route('/', createCmsMediaRouter({ authorizer, ...deps.media }))
  if (deps.documents) app.route('/', createCmsDocumentsRouter({ authorizer, ...deps.documents }))
  if (deps.presentation) app.route('/', createAdminPresentationRouter({ authorizer, ...deps.presentation }))
  if (deps.render) app.route('/', createRenderRouter({ authorizer, ...deps.render })); if (deps.ssr) app.route('/', createSsrRouter(deps.ssr))
  if (deps.ai) app.route('/', createCmsAiRouter({ authorizer, ...deps.ai }))
  if (deps.tokens) app.route('/', createAdminTokensRouter({ authorizer, ...deps.tokens }))
  if (deps.adminDomains) app.route('/', createAdminDomainsRouter({ authorizer, ...deps.adminDomains }))
  if (deps.adminWebhooks) app.route('/', createAdminWebhooksRouter({ authorizer, ...deps.adminWebhooks }))
  if (deps.realtime) app.route('/', createRealtimeRouter(deps.realtime))
  if (deps.expo) app.route('/', createExpoRouter({ authorizer, ...deps.expo }))
  if (deps.auth) app.route('/', createAuthRouter(deps.auth))
  if (deps.collaboration) app.route('/', createCollaborationRouter({ authorizer, ...deps.collaboration }))
  if (deps.i18n) app.route('/', createI18nRouter({ authorizer, ...deps.i18n }))
  if (deps.seo) app.route('/', createSeoRouter({ authorizer, ...deps.seo }))
  if (deps.adminComponents) app.route('/', createAdminComponentsRouter({ authorizer, ...deps.adminComponents }))
  if (deps.releases) app.route('/', createReleasesRouter({ authorizer, ...deps.releases }))
  if (deps.search) app.route('/', createSearchRouter({ authorizer, ...deps.search }))
  if (deps.internalTls) app.route('/', createInternalTlsRouter(deps.internalTls))
  if (deps.plugins?.length) { registerPluginRoutes(app, deps.plugins, { cms: deps.cms }); app.route('/', createPluginsRouter({ plugins: deps.plugins, ctx: { cms: deps.cms }, authorizer })) }

  registerErrorHandlers(app)
  return app
}
