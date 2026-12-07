import { Hono } from 'hono'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { SchemaRegistry } from '../cms/registry/schema-registry.js'
import type { PageStore } from '../cms/pages/page-repo.js'
import type { createDocumentService } from '../cms/documents/document-service.js'
import type { RedirectStore } from '../cms/seo/redirect-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'
import { auditSiteLinks } from '../cms/seo/link-auditor.js'
export type AuditLinksDeps={sites:SiteStore;registry:SchemaRegistry;pages:PageStore;service:ReturnType<typeof createDocumentService>;redirects?:RedirectStore;authorizer?:Authorizer}
export function createAuditLinksRouter(d:AuditLinksDeps){const r=new Hono(),auth=d.authorizer??allowAllAuthorizer;r.get('/api/v1/admin/sites/:siteSlug/audit/links',async c=>{await auth.authorize(c,'schema:read');const site=await d.sites.findBySlug(c.req.param('siteSlug'));if(!site)throw new ApiError(404,'SITE_NOT_FOUND','Site not found');return c.json(await auditSiteLinks({...d,siteId:site.id}))});return r}
