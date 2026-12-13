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
  listFollowing(siteId: string, followerId: string): Promise<string[]>
}
