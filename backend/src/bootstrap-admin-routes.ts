import type { Hono } from 'hono'
import type { AppDeps } from './app.js'
import type { Authorizer } from './cms/auth/authorizer.js'
import { createAdminSitesRouter } from './routes/cms-admin-sites.js'
import { createAdminWorkflowsRouter } from './routes/cms-admin-workflows.js'
import { createAdminRolesRouter } from './routes/cms-admin-roles.js'
import { createAdminEmailRouter } from './routes/cms-admin-email.js'
import { createAdminTransferRouter } from './routes/cms-admin-transfer.js'
import { createAdminDomainsRouter } from './routes/cms-admin-domains.js'
import { createAdminWebhooksRouter } from './routes/cms-admin-webhooks.js'
import { createExpoRouter } from './routes/cms-expo.js'

export type AdminRouteStage = 'sites' | 'workflows' | 'users' | 'platform'
export function mountAdminAppRoutes(app: Hono, deps: AppDeps, authorizer: Authorizer | undefined, stage?: AdminRouteStage): void {
  if (!stage || stage === 'sites') if (deps.adminSites) app.route('/', createAdminSitesRouter({ authorizer, ...deps.adminSites }))
  if (!stage || stage === 'workflows') {
    if (deps.workflows) app.route('/', createAdminWorkflowsRouter({ authorizer, ...deps.workflows }))
    if (deps.roles) app.route('/', createAdminRolesRouter({ authorizer, roles: deps.roles }))
  }
  if (!stage || stage === 'users') {
    if (deps.email) app.route('/', createAdminEmailRouter({ authorizer, email: deps.email }))
    if (deps.transfer) app.route('/', createAdminTransferRouter({ authorizer, ...deps.transfer }))
  }
  if (!stage || stage === 'platform') {
    if (deps.adminDomains) app.route('/', createAdminDomainsRouter({ authorizer, ...deps.adminDomains }))
    if (deps.adminWebhooks) app.route('/', createAdminWebhooksRouter({ authorizer, ...deps.adminWebhooks }))
    if (deps.expo) app.route('/', createExpoRouter({ authorizer, ...deps.expo }))
  }
}
