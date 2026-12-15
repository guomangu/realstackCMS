import type { CreateUserInput, InvitationDef, MemberDef, SessionDef, UserDef, UserStore } from '../../src/cms/auth/user-store.js'
import { randomUUID } from 'node:crypto'
import { ApiError } from '../../src/lib/errors.js'

type MemoryUser = UserDef & { passwordHash: string | null }
type State = { users: MemoryUser[]; sessions: SessionDef[]; invitations: Array<InvitationDef & { tokenHash: string }>
  members: MemberDef[]; createUser: (input: CreateUserInput) => UserDef }
type Mutations = Pick<UserStore, 'registerUser' | 'setPasswordReset' | 'consumePasswordReset' | 'changePasswordAndRevoke' | 'createSession' | 'rotateSession'>

export function createMemoryAuthMutations(state: State): Mutations {
  const { users, sessions, invitations, members, createUser } = state
  const resets = new Map<string, { hash: string; expiresAt: Date }>()
  const revoke = (id: string, now: Date) => {
    for (const session of sessions) if (session.userId === id && !session.revokedAt) session.revokedAt = now.toISOString()
  }
  return {
    registerUser: async (input) => {
      const email = input.email.trim().toLowerCase(), now = new Date()
      const invitation = users.length && input.invitationTokenHash ? invitations.find((i) => i.tokenHash === input.invitationTokenHash) : undefined
      if (!users.length && !input.bootstrapAuthorized) throw new ApiError(403, 'BOOTSTRAP_REQUIRED', 'Amorçage non autorisé.')
      if (users.length && !input.invitationTokenHash) throw new ApiError(403, 'INVITATION_REQUIRED', 'Invitation requise.')
      if (users.length && (!invitation || invitation.acceptedAt || new Date(invitation.expiresAt) <= now || invitation.email.trim().toLowerCase() !== email)) {
        throw new ApiError(400, 'INVITATION_INVALID', 'Invitation invalide ou expirée.')
      }
      const roleSlug = invitation?.roleSlug ?? 'admin'
      const user = createUser({ email, displayName: input.displayName, passwordHash: input.passwordHash, roleSlug })
      if (invitation?.siteId) members.push({ id: randomUUID(), userId: user.id, siteId: invitation.siteId, roleSlug, rowRules: {}, fieldRules: {} })
      if (invitation) invitation.acceptedAt = now.toISOString()
      return user
    },
    setPasswordReset: async (id, hash, expiresAt) => { if (users.some((u) => u.id === id && u.accountStatus === 'ACTIVE')) resets.set(id, { hash, expiresAt }) },
    consumePasswordReset: async (hash, passwordHash, now) => {
      const entry = [...resets].find(([, reset]) => reset.hash === hash && reset.expiresAt > now)
      const user = entry && users.find((u) => u.id === entry[0] && u.accountStatus === 'ACTIVE')
      if (!user) return false
      user.passwordHash = passwordHash; user.hasPassword = true; resets.delete(user.id); revoke(user.id, now)
      return true
    },
    changePasswordAndRevoke: async (id, expectedHash, passwordHash) => {
      const user = users.find((u) => u.id === id && u.passwordHash === expectedHash && u.accountStatus === 'ACTIVE')
      if (!user) return false
      user.passwordHash = passwordHash; user.hasPassword = true; resets.delete(id); revoke(id, new Date())
      return true
    },
    createSession: async (input) => {
      const user = users.find((u) => u.id === input.userId)
      if (!user || user.accountStatus !== 'ACTIVE' || (input.expectedPasswordHash !== undefined && user.passwordHash !== input.expectedPasswordHash)) {
        throw new ApiError(401, 'INVALID_CREDENTIALS', 'Identifiants invalides.')
      }
      const session: SessionDef = { id: randomUUID(), userId: input.userId, accessTokenHash: input.accessTokenHash,
        refreshTokenHash: input.refreshTokenHash, userAgent: input.userAgent ?? null, ip: input.ip ?? null,
        expiresAt: input.expiresAt.toISOString(), refreshExpiresAt: input.refreshExpiresAt.toISOString(), revokedAt: null }
      sessions.push(session)
      return session
    },
    rotateSession: async (input) => {
      const session = sessions.find((s) => s.id === input.id && s.refreshTokenHash === input.expectedRefreshTokenHash && !s.revokedAt && new Date(s.refreshExpiresAt) > new Date())
      if (!session) throw new ApiError(401, 'SESSION_INVALID', 'Session invalide ou révoquée.')
      Object.assign(session, { accessTokenHash: input.accessTokenHash, refreshTokenHash: input.refreshTokenHash,
        expiresAt: input.expiresAt.toISOString(), refreshExpiresAt: input.refreshExpiresAt.toISOString() })
      return session
    },
  }
}
