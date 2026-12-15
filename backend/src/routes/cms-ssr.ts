import { Hono, type Context, type Next } from 'hono'
import type { TagCache } from '../cms/cache/tag-cache.js'
import type { DomainStore } from '../cms/domains/domain-store.js'
import { normalizeHostnameSafe } from '../cms/domains/domain.types.js'
import type { RenderRouterDeps } from './cms-render.js'
import { serveSsrPage } from './cms-ssr-page.js'

export interface SsrRouterDeps extends RenderRouterDeps {
  tagCache?: TagCache
  cacheTtlSec?: number
  appScripts?: string[]
  domains?: DomainStore
}

/** Routes publiques historiques accessibles sur le domaine de l'API. */
export function createSsrRouter(deps: SsrRouterDeps): Hono {
  const router = new Hono()
  const handler = (c: Context) => serveSsrPage(c, deps, c.req.param('siteSlug') as string, c.req.path.replace(/^\/s\/[^/]+/, '') || '/')
  router.get('/s/:siteSlug', handler)
  router.get('/s/:siteSlug/*', handler)
  return router
}

const reserved = /^\/(?:s|studio|login|accept-invitation|reset-password|api|health|internal|metrics|_expo|assets)(?:\/|$)/i
const asset = /\.(?:html|js|mjs|css|map|json|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|txt)$/i

/** Résout uniquement les domaines publics vérifiés avant la route de secours de l'API. */
export function createDomainSsrMiddleware(deps: SsrRouterDeps) {
  return async (c: Context, next: Next) => {
    const path = c.req.path
    if (!deps.domains || !['GET', 'HEAD'].includes(c.req.method) || reserved.test(path) || asset.test(path)) return next()
    const host = normalizeHostnameSafe(c.req.header('host'))
    const domain = host ? await deps.domains.findByHostname(host) : null
    if (!domain || domain.dnsStatus !== 'verified' || !['primary', 'alias'].includes(domain.role)) {
      if (c.req.header('x-realstack-public-route') === '1') return c.body(null, 421)
      return next()
    }
    const site = await deps.sites.findById(domain.siteId)
    if (!site || site.status !== 'published') return c.json({ error: 'SITE_NOT_FOUND' }, 404)
    return serveSsrPage(c, deps, site.slug, path, host!, site.id)
  }
}
