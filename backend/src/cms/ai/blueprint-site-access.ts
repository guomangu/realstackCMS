import type { Context } from 'hono'
import { assertActorSiteAccess, type ActorContext } from '../auth/authorizer.js'
import type { SiteStore } from '../admin/site-store.js'
import { ApiError } from '../../lib/errors.js'

export async function assertBlueprintSiteAccess(sites: Pick<SiteStore, 'findBySlug'>, c: Context, actor: ActorContext, siteSlug: string): Promise<void> {
  const headerSite = c.req.header('x-site-slug')
  if (headerSite && headerSite !== siteSlug) throw new ApiError(403, 'SITE_MISMATCH', 'The site header does not match the blueprint site.')
  const site = await sites.findBySlug(siteSlug)
  assertActorSiteAccess(actor, site?.id ?? null, siteSlug)
}

export async function assertActorQuerySiteAccess(sites: Pick<SiteStore, 'findBySlug'>, actor: ActorContext, siteSlug?: string): Promise<void> {
  if (actor.allowedSiteIds == null) return
  if (!siteSlug) throw new ApiError(403, 'SITE_SCOPE_REQUIRED', 'Un site autorisé doit être précisé.')
  const site = await sites.findBySlug(siteSlug)
  assertActorSiteAccess(actor, site?.id ?? null, siteSlug)
}
