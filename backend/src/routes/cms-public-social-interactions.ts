import { Hono } from 'hono'
import type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'
import { mountAdminSocialModerationRoutes } from './cms-admin-social-moderation.js'
import { mountPublicSocialPostRoutes } from './cms-public-social-posts.js'
import { mountPublicSocialProfileRoutes } from './cms-public-social-profiles.js'
import { mountPublicSocialFollowingRoutes } from './cms-public-social-following.js'
import { mountPublicSocialStoryRoutes } from './cms-public-social-stories.js'

export type { PublicSocialInteractionDeps } from './cms-public-social-helpers.js'

export function createPublicSocialInteractionsRouter(deps: PublicSocialInteractionDeps): Hono {
  const router = new Hono()
  mountPublicSocialPostRoutes(router, deps)
  mountPublicSocialProfileRoutes(router, deps)
  mountPublicSocialFollowingRoutes(router, deps)
  mountPublicSocialStoryRoutes(router, deps)
  mountAdminSocialModerationRoutes(router, deps)
  return router
}
