import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsInvitations, cmsSessions, cmsSiteMembers, cmsUsers } from '../../db/schema.js'
import { ApiError } from '../../lib/errors.js'
import { userToDef } from './user-mappers.js'
import type { UserStore } from './user-store.js'

type AuthOperations = Pick<UserStore, 'registerUser' | 'setPasswordReset' | 'consumePasswordReset' | 'changePasswordAndRevoke'>
type Transaction = Parameters<Parameters<ReturnType<typeof getDb>['transaction']>[0]>[0]

async function revokeSessions(tx: Transaction, userId: string, now: Date): Promise<void> {
  await tx.update(cmsSessions).set({ revokedAt: now }).where(and(eq(cmsSessions.userId, userId), isNull(cmsSessions.revokedAt)))
}

function uniqueViolation(error: unknown): boolean {
  for (let depth = 0; error && depth < 5; depth++) {
    const current = error as { code?: string; cause?: unknown }
    if (current.code === '23505') return true
    error = current.cause
  }
  return false
}

export function createDrizzleAuthOperations(): AuthOperations {
  return {
    registerUser: async (input) => {
      const email = input.email.trim().toLowerCase()
      try {
        return await getDb().transaction(async (tx) => {
          // Serialize bootstrap with every insert into cms_users, including OIDC inserts.
          await tx.execute(sql`LOCK TABLE cms_users IN SHARE ROW EXCLUSIVE MODE`)
          const [existing] = await tx.select({ id: cmsUsers.id }).from(cmsUsers).limit(1)
          const now = new Date()
          let roleSlug = 'admin', siteId: string | null = null, invitationId: string | null = null
          if (!existing) {
            if (!input.bootstrapAuthorized) throw new ApiError(403, 'BOOTSTRAP_REQUIRED', 'Amorçage non autorisé.')
          } else {
            if (!input.invitationTokenHash) throw new ApiError(403, 'INVITATION_REQUIRED', 'Invitation requise.')
            const [inv] = await tx.select().from(cmsInvitations).where(and(
              eq(cmsInvitations.tokenHash, input.invitationTokenHash), isNull(cmsInvitations.acceptedAt), gt(cmsInvitations.expiresAt, now)
            )).for('update')
            if (!inv || inv.email.trim().toLowerCase() !== email) throw new ApiError(400, 'INVITATION_INVALID', 'Invitation invalide ou expirée.')
            roleSlug = inv.roleSlug; siteId = inv.siteId; invitationId = inv.id
          }
          const [user] = await tx.insert(cmsUsers).values({ email, displayName: input.displayName, passwordHash: input.passwordHash, roleSlug }).returning()
          if (siteId) await tx.insert(cmsSiteMembers).values({ userId: user.id, siteId, roleSlug })
          if (invitationId) await tx.update(cmsInvitations).set({ acceptedAt: now }).where(eq(cmsInvitations.id, invitationId))
          return userToDef(user)
        })
      } catch (error) {
        if (uniqueViolation(error)) throw new ApiError(409, 'USER_CONFLICT', 'Email déjà utilisé.')
        throw error
      }
    },
    setPasswordReset: async (userId, tokenHash, expiresAt) => {
      await getDb().update(cmsUsers).set({ resetTokenHash: tokenHash, resetExpiresAt: expiresAt, updatedAt: new Date() })
        .where(and(eq(cmsUsers.id, userId), eq(cmsUsers.accountStatus, 'ACTIVE')))
    },
    consumePasswordReset: async (tokenHash, passwordHash, now) => getDb().transaction(async (tx) => {
      const [user] = await tx.update(cmsUsers).set({ passwordHash, resetTokenHash: null, resetExpiresAt: null, updatedAt: now })
        .where(and(eq(cmsUsers.resetTokenHash, tokenHash), gt(cmsUsers.resetExpiresAt, now), eq(cmsUsers.accountStatus, 'ACTIVE'))).returning({ id: cmsUsers.id })
      if (!user) return false
      await revokeSessions(tx, user.id, now)
      return true
    }),
    changePasswordAndRevoke: async (userId, expectedHash, passwordHash) => getDb().transaction(async (tx) => {
      const now = new Date()
      const [user] = await tx.update(cmsUsers).set({ passwordHash, resetTokenHash: null, resetExpiresAt: null, updatedAt: now })
        .where(and(eq(cmsUsers.id, userId), eq(cmsUsers.passwordHash, expectedHash), eq(cmsUsers.accountStatus, 'ACTIVE'))).returning({ id: cmsUsers.id })
      if (!user) return false
      await revokeSessions(tx, user.id, now)
      return true
    }),
  }
}
