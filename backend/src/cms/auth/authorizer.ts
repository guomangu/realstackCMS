import type { Context } from 'hono'
import { ApiError } from '../../lib/errors.js'

import type { FieldRules, RowRules } from './field-row-rules.js'

/** Acteur authentifi\u00e9 (utilisateur, IA, harvester ou syst\u00e8me interne). */
export interface ActorContext {
  type: 'user' | 'ai' | 'harvester' | 'system'
  id: string
  scopes: string[]
  /** Null/undefined means unrestricted; arrays contain canonical site IDs. */
  allowedSiteIds?: string[] | null
  rowRules?: RowRules
  fieldRules?: FieldRules
}

/** Port d'autorisation : r\u00e9sout l'acteur et v\u00e9rifie le scope requis. */
export interface Authorizer {
  authorize: (c: Context, scope: string) => Promise<ActorContext>
}

/** Autoriseur permissif par d\u00e9faut (d\u00e9veloppement) ; remplac\u00e9 par le RBAC token en Phase 4. */
export const allowAllAuthorizer: Authorizer = {
  authorize: async () => ({ type: 'system', id: 'dev', scopes: ['*'] }),
}

/** V\u00e9rifie un scope atomique avec jokers `*` et `prefix:*`. */
export function hasScope(actor: ActorContext, scope: string): boolean {
  return actor.scopes.some(
    (s) => s === '*' || s === scope || (s.endsWith(':*') && scope.startsWith(s.slice(0, -1)))
  )
}

/** Enforces the same site boundary for routes whose target site is carried in the body. */
export function assertActorSiteAccess(actor: ActorContext, siteId: string | null, siteSlug: string): void {
  if (actor.allowedSiteIds == null) return
  if (!siteId || !actor.allowedSiteIds.includes(siteId)) {
    throw new ApiError(403, 'SITE_NOT_ALLOWED', `Site non autorisé : ${siteSlug}.`)
  }
}

/** Essaie d'autoriser sans lever : retourne null si non authentifié (lecture publique). */
export async function tryAuthorize(auth: Authorizer, c: Context, scope: string): Promise<ActorContext | null> {
  try {
    return await auth.authorize(c, scope)
  } catch (error) {
    const bearer = c.req.header('authorization')
    const sessionCookie = /(?:^|;\s*)rsk_access=/.test(c.req.header('cookie') ?? '')
    if (bearer || sessionCookie) throw error
    return null
  }
}
