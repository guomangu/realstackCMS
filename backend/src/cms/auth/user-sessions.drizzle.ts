import { and, eq, gt, isNull } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsSessions, cmsUsers } from '../../db/schema.js'
import { ApiError } from '../../lib/errors.js'
import { sessionToDef } from './user-mappers.js'
import type { UserStore } from './user-store.js'

export function createDrizzleSessionMutations(): Pick<UserStore, 'createSession' | 'rotateSession'> {
  return {
    createSession: async (input) => getDb().transaction(async (tx) => {
      const [user] = await tx.select({ passwordHash: cmsUsers.passwordHash, status: cmsUsers.accountStatus }).from(cmsUsers)
        .where(eq(cmsUsers.id, input.userId)).for('update')
      if (!user || user.status !== 'ACTIVE' || (input.expectedPasswordHash !== undefined && user.passwordHash !== input.expectedPasswordHash)) {
        throw new ApiError(401, 'INVALID_CREDENTIALS', 'Identifiants invalides.')
      }
      const [row] = await tx.insert(cmsSessions).values({ userId: input.userId, accessTokenHash: input.accessTokenHash,
        refreshTokenHash: input.refreshTokenHash, expiresAt: input.expiresAt, refreshExpiresAt: input.refreshExpiresAt,
        userAgent: input.userAgent ?? null, ip: input.ip ?? null }).returning()
      return sessionToDef(row)
    }),
    rotateSession: async (input) => {
      const [row] = await getDb().update(cmsSessions).set({ accessTokenHash: input.accessTokenHash,
        refreshTokenHash: input.refreshTokenHash, expiresAt: input.expiresAt, refreshExpiresAt: input.refreshExpiresAt })
        .where(and(eq(cmsSessions.id, input.id), eq(cmsSessions.refreshTokenHash, input.expectedRefreshTokenHash),
          isNull(cmsSessions.revokedAt), gt(cmsSessions.refreshExpiresAt, new Date()))).returning()
      if (!row) throw new ApiError(401, 'SESSION_INVALID', 'Session invalide ou révoquée.')
      return sessionToDef(row)
    },
  }
}
