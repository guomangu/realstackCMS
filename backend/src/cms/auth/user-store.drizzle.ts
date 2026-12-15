import { eq, sql } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsInvitations, cmsSessions, cmsUsers } from '../../db/schema.js'
import { ApiError } from '../../lib/errors.js'
import { invitationToDef, rolePermissions, sessionToDef, userToDef } from './user-mappers.js'
import { createDrizzleAuthOperations } from './user-auth-operations.drizzle.js'
import { createDrizzleSessionMutations } from './user-sessions.drizzle.js'
import type { CreateUserInput, UserStore } from './user-store.js'

/** Implémentation Drizzle/Postgres : utilisateurs, sessions, invitations (membres dans member-store.drizzle.ts). */
export function createDrizzleUserStore(): UserStore {
  const db = () => getDb()
  return {
    ...createDrizzleAuthOperations(),
    ...createDrizzleSessionMutations(),
    createUser: async (input: CreateUserInput) => {
      try {
        const [row] = await db()
          .insert(cmsUsers)
          .values({ email: input.email.trim().toLowerCase(), displayName: input.displayName, passwordHash: input.passwordHash ?? null, pinHash: null, magicTokenHash: null, roleSlug: input.roleSlug ?? 'viewer' })
          .returning()
        return userToDef(row)
      } catch (error) {
        throw new ApiError(409, 'USER_CONFLICT', `Email déjà utilisé : ${input.email}.`, error)
      }
    },
    findUserByEmail: async (email) => {
      const [row] = await db().select().from(cmsUsers).where(sql`lower(${cmsUsers.email}) = ${email.trim().toLowerCase()}`).limit(1)
      return row ? (userToDef(row, true) as never) : null
    },
    findUserById: async (id) => {
      const [row] = await db().select().from(cmsUsers).where(eq(cmsUsers.id, id)).limit(1)
      return row ? userToDef(row) : null
    },
    listUsers: async () => (await db().select().from(cmsUsers).where(eq(cmsUsers.accountStatus, 'ACTIVE'))).map((r) => userToDef(r)),
    countUsers: async () => (await db().select().from(cmsUsers)).length,
    findRolePermissions: (slug) => rolePermissions(db, slug),
    findSessionByAccessHash: async (hash) => {
      const [row] = await db().select().from(cmsSessions).where(eq(cmsSessions.accessTokenHash, hash)).limit(1)
      if (!row) return null
      const user = await db().select().from(cmsUsers).where(eq(cmsUsers.id, row.userId)).limit(1)
      return { ...sessionToDef(row), user: user[0] ? userToDef(user[0]) : (null as never) }
    },
    findSessionByRefreshHash: async (hash) => {
      const [row] = await db().select().from(cmsSessions).where(eq(cmsSessions.refreshTokenHash, hash)).limit(1)
      if (!row) return null
      const user = await db().select().from(cmsUsers).where(eq(cmsUsers.id, row.userId)).limit(1)
      return { ...sessionToDef(row), user: user[0] ? userToDef(user[0]) : (null as never) }
    },
    revokeSession: async (id) => {
      await db().update(cmsSessions).set({ revokedAt: new Date() }).where(eq(cmsSessions.id, id))
    },
    revokeUserSessions: async (userId) => {
      await db().update(cmsSessions).set({ revokedAt: new Date() }).where(eq(cmsSessions.userId, userId))
    },
    createInvitation: async (input) => {
      const [row] = await db()
        .insert(cmsInvitations)
        .values({ email: input.email, siteId: input.siteId, roleSlug: input.roleSlug, tokenHash: input.tokenHash, expiresAt: input.expiresAt })
        .returning()
      return invitationToDef(row)
    },
    findInvitationByTokenHash: async (hash) => {
      const [row] = await db().select().from(cmsInvitations).where(eq(cmsInvitations.tokenHash, hash)).limit(1)
      return row ? invitationToDef(row) : null
    },
    markInvitationAccepted: async (id) => {
      await db().update(cmsInvitations).set({ acceptedAt: new Date() }).where(eq(cmsInvitations.id, id))
    },
  }
}
