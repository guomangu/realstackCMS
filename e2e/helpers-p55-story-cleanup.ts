import type { APIRequestContext } from '@playwright/test'
import { issueP52Token, p52Request, revokeP52Token } from './helpers-p52-token-api'
import type { P55StoryCleanupTarget, P55StoryIds, P55StorySite } from './helpers-p55-story-types'

const allowed = (slug: string) => /^p55-(stories|outside)-[a-z0-9-]+$/.test(slug)
const validId = (id: string) => /^[0-9a-f-]{36}$/i.test(id)
async function attempt(errors: unknown[], action: () => Promise<void>) { try { await action() } catch (error) { errors.push(error) } }
async function remove(request: APIRequestContext, token: string, path: string, label: string) {
  const response = await p52Request(request, token, path, 'DELETE')
  if (![200, 404].includes(response.status())) throw new Error(`P55 ${label} cleanup returned HTTP ${response.status()}.`)
}
export async function cleanupP55Stories(request: APIRequestContext, target: P55StoryCleanupTarget) {
  const errors: unknown[] = [], sites = [target.main, target.foreign].filter((site): site is P55StorySite => Boolean(site?.slug && allowed(site.slug)))
  const ids = sites.map((site) => site.id).filter((id) => validId(id))
  let token: Awaited<ReturnType<typeof issueP52Token>> | undefined
  if (ids.length) try {
    const issued = await issueP52Token('P55 scoped cleanup', ['site:write', 'content:write', 'content:publish', 'media:write'], ids)
    if ([...(issued.allowedSiteIds ?? [])].sort().join(',') !== [...ids].sort().join(',')) { await revokeP52Token(issued.id); throw new Error('P55 cleanup token site allowlist is not exact.') }
    token = issued
  } catch (error) { errors.push(error) }
  const contentToken = token?.token ?? target.agent?.token, adminToken = token?.token ?? target.creator?.token
  for (const site of sites) if (contentToken && validId(site.id) && adminToken) await cleanupSite(request, contentToken, adminToken, site, target, errors)
  else if (adminToken) await attempt(errors, () => remove(request, adminToken, `/api/v1/admin/sites/${site.slug}`, 'partial site'))
  else errors.push(new Error('P55 cleanup has no authorized site token.'))
  if (token) await attempt(errors, () => revokeP52Token(token!.id))
  if (target.agent?.id) await attempt(errors, () => revokeP52Token(target.agent!.id))
  if (errors.length) throw new AggregateError(errors, 'P55 scoped cleanup failed.')
}
async function cleanupSite(request: APIRequestContext, contentToken: string, adminToken: string, site: P55StorySite, target: P55StoryCleanupTarget, errors: unknown[]) {
  const ids = target.stories ?? {}, mainIds: (keyof P55StoryIds)[] = ['own', 'followed', 'stranger', 'expired']
  for (const key of site.slug.startsWith('p55-stories-') ? mainIds : ['foreign'] as const) {
    const id = ids[key]; if (id && validId(id)) await attempt(errors, () => remove(request, contentToken, `/api/v1/cms/${site.slug}/story/${id}`, 'story'))
  }
  if (site.mediaId && validId(site.mediaId)) await attempt(errors, () => remove(request, contentToken, `/api/v1/cms/${site.slug}/media/${site.mediaId}`, 'media'))
  for (const id of site.storyMediaIds ?? []) if (validId(id)) await attempt(errors, () => remove(request, contentToken, `/api/v1/cms/${site.slug}/media/${id}`, 'story media'))
  const users = site.slug.startsWith('p55-stories-') ? ['viewer', 'followed', 'stranger'] as const : ['foreign'] as const
  for (const name of users) { const id = target.actors?.[name]?.id; if (id && validId(id)) await attempt(errors, () => remove(request, adminToken, `/api/v1/admin/sites/${site.slug}/end-users/${id}`, 'visitor')) }
  await attempt(errors, () => remove(request, adminToken, `/api/v1/admin/sites/${site.slug}`, 'site'))
}
