import { randomBytes } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../lib/errors.js'
import { accountLink } from '../cms/auth/account-links.js'
import { hashToken } from '../cms/auth/session-service.js'
import type { AuthDeps } from './cms-auth.js'
import type { SessionHelpers } from './cms-auth-helpers.js'

export function createAuthRecoveryRouter(deps: AuthDeps, limited: SessionHelpers['limited']): Hono {
  const router = new Hono()
  router.post('/api/v1/auth/forgot-password', async (c) => {
    await limited(c)
    const { email } = z.object({ email: z.string().trim().email().max(255) }).parse(await c.req.json())
    if (deps.rateLimiter && !(await deps.rateLimiter.check('reset-account:' + hashToken(email.toLowerCase()))).allowed) {
      throw new ApiError(429, 'RATE_LIMITED', 'Trop de tentatives, réessayez plus tard.')
    }
    // Keep the response independent of account existence and delivery latency.
    void (async () => {
      const user = await deps.users.findUserByEmail(email.toLowerCase())
      if (!user || user.accountStatus !== 'ACTIVE' || !deps.email) return
      const token = randomBytes(32).toString('hex')
      await deps.users.setPasswordReset(user.id, hashToken(token), new Date(Date.now() + 3600000))
      await deps.email.send(user.email, 'Password reset', `Reset your password: ${accountLink('/reset-password', token)}`)
    })().catch(() => console.warn('[auth] password reset delivery failed'))
    return c.json({ accepted: true })
  })
  router.post('/api/v1/auth/reset-password', async (c) => {
    await limited(c)
    const body = z.object({ token: z.string(), password: z.string().min(8).max(256) }).parse(await c.req.json())
    if (!/^[a-f0-9]{64}$/.test(body.token)) throw new ApiError(400, 'RESET_TOKEN_INVALID', 'Jeton invalide ou expiré.')
    const ok = await deps.users.consumePasswordReset(hashToken(body.token), await deps.hasher.hash(body.password), new Date())
    if (!ok) throw new ApiError(400, 'RESET_TOKEN_INVALID', 'Jeton invalide ou expiré.')
    return c.json({ reset: true })
  })
  return router
}
