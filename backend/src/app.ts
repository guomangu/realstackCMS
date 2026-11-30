import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { checkDatabaseHealth } from './db/client.js'
import { parseCorsOrigins } from './lib/env.js'
import { registerErrorHandlers } from './lib/errors.js'
import { checkRedisHealth } from './lib/queue.js'
import { createHarvestRouter, type HarvestDeps } from './routes/harvest.js'
import { createHealthRouter, type HealthDeps } from './routes/health.js'
import { createLocationsRouter, type LocationsDeps } from './routes/locations.js'
import { createAdminSitesRouter, type AdminSitesDeps } from './routes/cms-admin-sites.js'
import { createAdminSchemaRouter, type AdminSchemaDeps } from './routes/cms-admin-schema.js'
import { createCmsDocumentsRouter, type CmsDocumentsDeps } from './routes/cms-documents.js'
import { createAdminPresentationRouter, type PresentationDeps } from './routes/cms-admin-presentation.js'
import { createRenderRouter, type RenderRouterDeps } from './routes/cms-render.js'
import { createCmsAiRouter, type CmsAiDeps } from './routes/cms-ai.js'
import { createAdminTokensRouter, type AdminTokensDeps } from './routes/cms-admin-tokens.js'
import { createCmsMediaRouter, type CmsMediaDeps } from './routes/cms-media.js'
import type { CmsContext } from './cms/cms-context.js'
import type { Authorizer } from './cms/auth/authorizer.js'

export interface AppDeps {
  health?: HealthDeps
  locations?: LocationsDeps
  harvest?: HarvestDeps
  corsOrigins?: string[]
  cms?: CmsContext
  adminSites?: AdminSitesDeps
  adminSchema?: AdminSchemaDeps
  documents?: CmsDocumentsDeps
  presentation?: PresentationDeps
  render?: RenderRouterDeps
  ai?: CmsAiDeps
  tokens?: AdminTokensDeps
  media?: CmsMediaDeps
  authorizer?: Authorizer
}

/** Construit l'application Hono avec sécurité, CORS, routes et gestion d'erreurs. */
export function createApp(deps: AppDeps = {}): Hono {
  const app = new Hono()
  const allowedOrigins = deps.corsOrigins ?? parseCorsOrigins(process.env.CORS_ORIGINS)

  app.use('*', secureHeaders())
  app.use(
    '*',
    cors({
      origin: (origin) => (allowedOrigins.includes('*') || allowedOrigins.includes(origin) ? origin : null),
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Site-Slug', 'Idempotency-Key'],
    })
  )

  app.get('/', (c) =>
    c.json({ name: 'universal-stack-api', status: 'running', health: '/health', locations: '/api/locations' })
  )
  app.route('/', createHealthRouter(deps.health ?? { checkDb: checkDatabaseHealth, checkRedis: checkRedisHealth }))
  app.route('/', createLocationsRouter(deps.locations))
  app.route('/', createHarvestRouter(deps.harvest))
  const authorizer = deps.authorizer ?? deps.cms?.authorizer
  if (deps.adminSites) app.route('/', createAdminSitesRouter({ authorizer, ...deps.adminSites }))
  if (deps.adminSchema) app.route('/', createAdminSchemaRouter({ authorizer, ...deps.adminSchema }))
  if (deps.documents) app.route('/', createCmsDocumentsRouter({ authorizer, ...deps.documents }))
  if (deps.presentation) app.route('/', createAdminPresentationRouter({ authorizer, ...deps.presentation }))
  if (deps.render) app.route('/', createRenderRouter({ authorizer, ...deps.render }))
  if (deps.ai) app.route('/', createCmsAiRouter({ authorizer, ...deps.ai }))
  if (deps.tokens) app.route('/', createAdminTokensRouter({ authorizer, ...deps.tokens }))
  if (deps.media) app.route('/', createCmsMediaRouter({ authorizer, ...deps.media }))

  registerErrorHandlers(app)
  return app
}
