import type { Context } from 'hono'
import type { Authorizer, ActorContext } from '../../../auth/authorizer.js'
import type { EndUserStore } from '../../../auth/end-user-store.js'
import { verifyEndUserJwt } from '../../../auth/end-user-jwt.js'
export interface FormCaller { actor: ActorContext | null; ownerUserId: string | null; callerRole: string }
export async function resolveFormCaller(c: Context, siteId: string, auth: Authorizer, secret?: string, users?: EndUserStore): Promise<FormCaller> {
  const header = c.req.header('authorization') ?? '', bearer = header.match(/^Bearer\s+(.+)$/i)?.[1]
  if (bearer && secret) {
    const claims = verifyEndUserJwt(bearer, secret, siteId)
    if (claims) {
      const user = (await users?.listUsers(siteId))?.find((x) => x.id === claims.sub)
      if (user && !user.blocked && user.confirmed) return { actor: { type: 'user', id: user.id, scopes: [user.roleSlug] }, ownerUserId: user.id, callerRole: user.roleSlug }
    }
  }
  if (!header && !c.req.header('cookie')) return { actor: null, ownerUserId: null, callerRole: 'public' }
  try { const actor = await auth.authorize(c, 'site:read'); return { actor, ownerUserId: null, callerRole: actor.scopes.find((x) => x !== '*') ?? actor.type } }
  catch { return { actor: null, ownerUserId: null, callerRole: 'public' } }
}
