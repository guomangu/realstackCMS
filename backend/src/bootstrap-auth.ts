import type { CmsContext } from './cms/cms-context.js'
import type { AuthDeps } from './routes/cms-auth.js'
import { createArgon2Hasher } from './cms/auth/password-hasher.js'
import { createRateLimiterFromEnv, selectAuthRateLimitOptions } from './lib/rate-limit.js'

/** Construit les AuthDeps (hasher Argon2id, rate-limiter, OIDC depuis l'env). */
export function buildAuthDeps(cms: CmsContext): AuthDeps {
  return {
    users: cms.users,
    sites: cms.sites,
    hasher: createArgon2Hasher(),
    rateLimiter: createRateLimiterFromEnv(selectAuthRateLimitOptions(process.env)),
    bootstrapToken: process.env.CMS_BOOTSTRAP_ADMIN_TOKEN,
    oidc: process.env.NODE_ENV !== 'production' && process.env.OIDC_ISSUER
      ? {
          config: {
            issuer: process.env.OIDC_ISSUER,
            clientId: process.env.OIDC_CLIENT_ID ?? '',
            clientSecret: process.env.OIDC_CLIENT_SECRET ?? '',
            redirectUri: process.env.OIDC_REDIRECT_URI ?? 'http://localhost:3000/api/v1/auth/oidc/callback',
          },
        }
      : undefined,
    stateSecret: process.env.AUTH_SECRET || undefined,
  }
}
