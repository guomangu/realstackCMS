import { Hono } from 'hono'
import { z } from 'zod'
import { and, eq, isNull, ne } from 'drizzle-orm'
import { getCookie } from 'hono/cookie'
import { getDb } from '../db/client.js'
import { cmsSessions, cmsUsers } from '../db/schema.js'
import type { AuthDeps } from './cms-auth.js'
import { createUserAuthorizer } from '../cms/auth/user-authorizer.js'
import { hashToken } from '../cms/auth/session-service.js'
import { ApiError } from '../lib/errors.js'

const Profile = z.object({ displayName: z.string().min(1).max(120).optional(), preferredLocale: z.string().min(2).max(10).optional(), preferredTheme: z.enum(['auto', 'light', 'dark']).optional() })
export function createAuthProfileRouter(deps: AuthDeps): Hono {
  const router = new Hono(), auth = deps.authorizer ?? createUserAuthorizer({ users: deps.users, sites: deps.sites })
  router.patch('/api/v1/auth/me', async (c) => {
    const actor = await auth.authorize(c, 'content:read'), patch = Profile.parse(await c.req.json())
    await getDb().update(cmsUsers).set(patch).where(eq(cmsUsers.id, actor.id))
    return c.json({ user: await deps.users.findUserById(actor.id) })
  })
  router.post('/api/v1/auth/change-password', async (c) => {
    const actor = await auth.authorize(c, 'content:read')
    const body = z.object({ currentPassword: z.string().max(256), newPassword: z.string().min(8).max(256) }).parse(await c.req.json())
    const identity = await deps.users.findUserById(actor.id)
    const user = identity && await deps.users.findUserByEmail(identity.email)
    if (!user?.passwordHash || !await deps.hasher.verify(user.passwordHash, body.currentPassword) ||
        !await deps.users.changePasswordAndRevoke(actor.id, user.passwordHash, await deps.hasher.hash(body.newPassword))) {
      throw new ApiError(400, 'PASSWORD_INVALID', 'Mot de passe actuel invalide.')
    }
    return c.json({ changed: true })
  })
  router.get('/api/v1/auth/me/sessions', async (c) => { const actor = await auth.authorize(c, 'content:read'), token = c.req.header('authorization')?.replace(/^Bearer\s+/i, '') ?? getCookie(c, 'rsk_access') ?? '', current = token ? hashToken(token) : ''; const rows = await getDb().select({ id: cmsSessions.id, userAgent: cmsSessions.userAgent, ip: cmsSessions.ip, expiresAt: cmsSessions.expiresAt, createdAt: cmsSessions.createdAt, accessTokenHash: cmsSessions.accessTokenHash }).from(cmsSessions).where(and(eq(cmsSessions.userId, actor.id), isNull(cmsSessions.revokedAt))); return c.json({ items: rows.map(({ accessTokenHash, ...rest }) => ({ ...rest, current: current !== '' && accessTokenHash === current })) }) })
  router.delete('/api/v1/auth/me/sessions/:sessionId', async (c) => { const actor = await auth.authorize(c, 'content:read'); await getDb().update(cmsSessions).set({ revokedAt: new Date() }).where(and(eq(cmsSessions.userId, actor.id), eq(cmsSessions.id, c.req.param('sessionId')))); return c.json({ revoked: true }) })
  router.delete('/api/v1/auth/me/sessions', async (c) => { const actor = await auth.authorize(c, 'content:read'); const token = c.req.header('authorization')?.replace(/^Bearer\s+/i, '') ?? getCookie(c, 'rsk_access') ?? ''; const current = token ? hashToken(token) : ''; await getDb().update(cmsSessions).set({ revokedAt: new Date() }).where(and(eq(cmsSessions.userId, actor.id), isNull(cmsSessions.revokedAt), ...(c.req.query('keepCurrent') === 'true' && current ? [ne(cmsSessions.accessTokenHash, current)] : []))); return c.json({ revoked: true }) })
  return router
}
