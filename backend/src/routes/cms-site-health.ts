import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { SchemaRegistry } from '../cms/registry/schema-registry.js'
import type { PageStore } from '../cms/pages/page-repo.js'
import type { FormStore } from '../cms/plugins/builtin/forms/forms-store.js'
import type { WebhookStore } from '../cms/webhooks/webhook-store.js'
import type { createDocumentService } from '../cms/documents/document-service.js'
import { normalizeSiteTheme, contrastRatio } from '../cms/pages/site-theme.js'

type Deps = { sites: SiteStore; registry?: SchemaRegistry; service?: ReturnType<typeof createDocumentService>; pages?: PageStore; forms?: Pick<FormStore, 'listForms'>; webhooks?: Pick<WebhookStore, 'listBySite'>; authorizer?: Authorizer }
export function createCmsSiteHealthRouter(deps: Deps): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  router.get('/api/v1/admin/sites/:siteSlug/health', async (c) => {
    await auth.authorize(c, 'site:read')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const [schema, pages, forms, webhooks] = await Promise.all([deps.registry?.getSchema(site.id), deps.pages?.listBySite(site.id), deps.forms?.listForms(site.id), deps.webhooks?.listBySite(site.id)])
    let publishedDocsCount = 0
    if (schema && deps.service) for (const entity of schema.entityTypes) {
      const result = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      publishedDocsCount += result.items.filter((item) => item.status === 'published').length
    }
    const publishedPagesCount = (pages ?? []).filter((page: any) => page.status === 'published').length
    const draftPagesCount = (pages ?? []).filter((page: any) => page.status === 'draft').length
    const theme = normalizeSiteTheme(site.themeTokens, site.siteVariables), ratio = contrastRatio(theme.colors.text, theme.colors.background), wcagAA = ratio >= 4.5
    const checks = { entitiesCount: schema?.entityTypes.length ?? 0, formsCount: forms?.length ?? 0, publishedPagesCount, draftPagesCount, publishedDocsCount, webhooksCount: webhooks?.length ?? 0, themeMode: theme.mode, contrastRatio: ratio, wcagAA }
    return c.json({ siteSlug: site.slug, siteName: site.name, healthy: wcagAA && publishedPagesCount > 0, checks })
  })
  return router
}
