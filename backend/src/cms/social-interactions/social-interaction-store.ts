import { randomUUID } from 'node:crypto'

export type SocialModerationStatus = 'pending' | 'approved' | 'rejected'

export interface SocialPostState {
  likes: number
  likedByMe: boolean
  commentsCount: number
}

export interface SocialComment {
  id: string
  siteId: string
  entityUid: string
  documentId: string
  authorId: string
  authorName: string
  authorHandle: string | null
  body: string
  status: SocialModerationStatus
  createdAt: string
  moderatedAt: string | null
  moderatedBy: string | null
}

export interface SocialProfileCounts {
  userId: string
  followerCount: number
  followingCount: number
  followedByMe: boolean
}

export interface SocialInteractionStore {
  getLikeCountsForDocuments(siteId: string, targets: Array<{ entityUid: string; documentId: string }>): Promise<Array<{ entityUid: string; documentId: string; likes: number }>>
  getPostState(siteId: string, entityUid: string, documentId: string, viewerId?: string): Promise<SocialPostState>
  setLike(siteId: string, userId: string, entityUid: string, documentId: string, liked: boolean): Promise<SocialPostState>
  listComments(siteId: string, entityUid: string, documentId: string, opts: { status: SocialModerationStatus; authorId?: string; limit?: number }): Promise<SocialComment[]>
  createComment(input: { siteId: string; entityUid: string; documentId: string; authorId: string; authorName: string; authorHandle: string | null; body: string }): Promise<SocialComment>
  listCommentsForModeration(siteId: string, status: SocialModerationStatus, limit?: number): Promise<SocialComment[]>
  moderateComment(siteId: string, commentId: string, status: Exclude<SocialModerationStatus, 'pending'>, moderatedBy?: string): Promise<SocialComment | null>
  getProfileCounts(siteId: string, targetUserId: string, viewerId?: string): Promise<SocialProfileCounts>
  setFollow(siteId: string, followerId: string, followedId: string, follow: boolean): Promise<SocialProfileCounts>
}

type LikeRow = { siteId: string; userId: string; entityUid: string; documentId: string; createdAt: string }
type FollowRow = { siteId: string; followerId: string; followedId: string; createdAt: string }

export function createMemorySocialInteractionStore(): SocialInteractionStore {
  const likes: LikeRow[] = []
  const follows: FollowRow[] = []
  const comments: SocialComment[] = []
  const postState = (siteId: string, entityUid: string, documentId: string, viewerId?: string): SocialPostState => ({
    likes: likes.filter((row) => row.siteId === siteId && row.entityUid === entityUid && row.documentId === documentId).length,
    likedByMe: !!viewerId && likes.some((row) => row.siteId === siteId && row.userId === viewerId && row.entityUid === entityUid && row.documentId === documentId),
    commentsCount: comments.filter((row) => row.siteId === siteId && row.entityUid === entityUid && row.documentId === documentId && row.status === 'approved').length,
  })
  const profileState = (siteId: string, targetUserId: string, viewerId?: string): SocialProfileCounts => ({
    userId: targetUserId,
    followerCount: follows.filter((row) => row.siteId === siteId && row.followedId === targetUserId).length,
    followingCount: follows.filter((row) => row.siteId === siteId && row.followerId === targetUserId).length,
    followedByMe: !!viewerId && follows.some((row) => row.siteId === siteId && row.followerId === viewerId && row.followedId === targetUserId),
  })
  return {
    getLikeCountsForDocuments: async (siteId, targets) => {
      const uniqueTargets = new Map(targets.map((target) => [JSON.stringify([target.entityUid, target.documentId]), target]))
      return [...uniqueTargets.values()].map(({ entityUid, documentId }) => ({
        entityUid,
        documentId,
        likes: likes.filter((row) => row.siteId === siteId && row.entityUid === entityUid && row.documentId === documentId).length,
      }))
    },
    getPostState: async (siteId, entityUid, documentId, viewerId) => postState(siteId, entityUid, documentId, viewerId),
    setLike: async (siteId, userId, entityUid, documentId, liked) => {
      const index = likes.findIndex((row) => row.siteId === siteId && row.userId === userId && row.entityUid === entityUid && row.documentId === documentId)
      if (liked && index < 0) likes.push({ siteId, userId, entityUid, documentId, createdAt: new Date().toISOString() })
      if (!liked && index >= 0) likes.splice(index, 1)
      return postState(siteId, entityUid, documentId, userId)
    },
    listComments: async (siteId, entityUid, documentId, opts) => comments
      .filter((row) => row.siteId === siteId && row.entityUid === entityUid && row.documentId === documentId && row.status !== 'rejected' && row.status === opts.status && (opts.status !== 'pending' || (opts.authorId !== undefined && opts.authorId === row.authorId)))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(0, Math.max(0, opts.limit ?? Number.MAX_SAFE_INTEGER)),
    createComment: async (input) => {
      const row: SocialComment = { id: randomUUID(), ...input, status: 'pending', createdAt: new Date().toISOString(), moderatedAt: null, moderatedBy: null }
      comments.push(row)
      return { ...row }
    },
    listCommentsForModeration: async (siteId, status, limit = 100) => comments.filter((row) => row.siteId === siteId && row.status === status).slice(0, Math.max(0, limit)).map((row) => ({ ...row })),
    moderateComment: async (siteId, commentId, status, moderatedBy) => {
      const row = comments.find((item) => item.siteId === siteId && item.id === commentId)
      if (!row) return null
      Object.assign(row, { status, moderatedAt: new Date().toISOString(), moderatedBy: moderatedBy ?? null })
      return { ...row }
    },
    getProfileCounts: async (siteId, targetUserId, viewerId) => profileState(siteId, targetUserId, viewerId),
    setFollow: async (siteId, followerId, followedId, follow) => {
      const index = follows.findIndex((row) => row.siteId === siteId && row.followerId === followerId && row.followedId === followedId)
      if (follow && index < 0) follows.push({ siteId, followerId, followedId, createdAt: new Date().toISOString() })
      if (!follow && index >= 0) follows.splice(index, 1)
      return profileState(siteId, followedId, followerId)
    },
  }
}
