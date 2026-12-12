import type { Hono, Context } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { createSocialInteractionContext } from './cms-public-social-helpers.js'

export function mountPublicSocialProfileRoutes(router: Hono, deps: PublicSocialInteractionDeps): void {
  const ctx = createSocialInteractionContext(deps), base = '/api/v1/public/:siteSlug/social/profiles/:handle'
  router.get(base, async (c) => {
    const site = await ctx.site(c.req.param('siteSlug')), viewer = await ctx.viewer(c, site.id, false)
    const { user, handle } = await ctx.profile(site.id, c.req.param('handle') ?? '')
    const counts = await deps.store.getProfileCounts(site.id, user.id, viewer?.id)
    return c.json({ handle, followerCount: counts.followerCount, followingCount: counts.followingCount, followedByMe: counts.followedByMe })
  })
  const updateFollow = async (c: Context, follow: boolean) => {
    const site = await ctx.site(c.req.param('siteSlug') ?? ''), viewer = await ctx.viewer(c, site.id, true)
    const { user: target, handle } = await ctx.profile(site.id, c.req.param('handle') ?? '')
    if (target.id === viewer!.id) throw new ApiError(400, 'CANNOT_FOLLOW_SELF', 'Vous ne pouvez pas vous suivre vous-même.')
    const counts = await deps.store.setFollow(site.id, viewer!.id, target.id, follow)
    return c.json({ handle, following: follow, followerCount: counts.followerCount, followingCount: counts.followingCount })
  }
  router.post(`${base}/follow`, (c) => updateFollow(c, true))
  router.delete(`${base}/follow`, (c) => updateFollow(c, false))
}
