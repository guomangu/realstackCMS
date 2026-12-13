import { and, asc, count, eq, sql } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsSocialComments, cmsSocialFollows, cmsSocialLikes } from '../../db/schema/social-interactions.js'
import type { SocialComment, SocialInteractionStore, SocialModerationStatus, SocialPostState, SocialProfileCounts } from './social-interaction-store.js'

const iso = (value: Date | null): string | null => value ? value.toISOString() : null
const hydrateComment = (row: typeof cmsSocialComments.$inferSelect): SocialComment => ({
  id: row.id,
  siteId: row.siteId,
  entityUid: row.entityUid,
  documentId: row.documentId,
  authorId: row.authorId,
  authorName: row.authorName,
  authorHandle: row.authorHandle,
  body: row.body,
  status: row.moderationStatus as SocialModerationStatus,
  createdAt: row.createdAt.toISOString(),
  moderatedAt: iso(row.moderatedAt),
  moderatedBy: row.moderatedBy,
})

export function createDrizzleSocialInteractionStore(): SocialInteractionStore {
  const db = () => getDb()
  const postState = async (siteId: string, entityUid: string, documentId: string, viewerId?: string): Promise<SocialPostState> => {
    const [likes, comments, ownLike] = await Promise.all([
      db().select({ value: count() }).from(cmsSocialLikes).where(and(eq(cmsSocialLikes.siteId, siteId), eq(cmsSocialLikes.entityUid, entityUid), eq(cmsSocialLikes.documentId, documentId))),
      db().select({ value: count() }).from(cmsSocialComments).where(and(eq(cmsSocialComments.siteId, siteId), eq(cmsSocialComments.entityUid, entityUid), eq(cmsSocialComments.documentId, documentId), eq(cmsSocialComments.moderationStatus, 'approved'))),
      viewerId ? db().select({ id: cmsSocialLikes.id }).from(cmsSocialLikes).where(and(eq(cmsSocialLikes.siteId, siteId), eq(cmsSocialLikes.userId, viewerId), eq(cmsSocialLikes.entityUid, entityUid), eq(cmsSocialLikes.documentId, documentId))).limit(1) : Promise.resolve([]),
    ])
    return { likes: Number(likes[0]?.value ?? 0), commentsCount: Number(comments[0]?.value ?? 0), likedByMe: ownLike.length > 0 }
  }
  const profileCounts = async (siteId: string, targetUserId: string, viewerId?: string): Promise<SocialProfileCounts> => {
    const [followers, following, ownFollow] = await Promise.all([
      db().select({ value: count() }).from(cmsSocialFollows).where(and(eq(cmsSocialFollows.siteId, siteId), eq(cmsSocialFollows.followedId, targetUserId))),
      db().select({ value: count() }).from(cmsSocialFollows).where(and(eq(cmsSocialFollows.siteId, siteId), eq(cmsSocialFollows.followerId, targetUserId))),
      viewerId ? db().select({ id: cmsSocialFollows.id }).from(cmsSocialFollows).where(and(eq(cmsSocialFollows.siteId, siteId), eq(cmsSocialFollows.followerId, viewerId), eq(cmsSocialFollows.followedId, targetUserId))).limit(1) : Promise.resolve([]),
    ])
    return { userId: targetUserId, followerCount: Number(followers[0]?.value ?? 0), followingCount: Number(following[0]?.value ?? 0), followedByMe: ownFollow.length > 0 }
  }
  return {
    getLikeCountsForDocuments: async (siteId, targets) => {
      const uniqueTargets = [...new Map(targets.map((target) => [JSON.stringify([target.entityUid, target.documentId]), target])).values()]
      if (!uniqueTargets.length) return []
      const result = await db().execute(sql`
        WITH targets AS (
          SELECT DISTINCT target."entityUid", target."documentId"
          FROM jsonb_to_recordset(${JSON.stringify(uniqueTargets)}::jsonb)
            AS target("entityUid" text, "documentId" text)
        )
        SELECT targets."entityUid" AS "entityUid", targets."documentId" AS "documentId",
          count(likes.id)::int AS "likes"
        FROM targets
        LEFT JOIN cms_social_likes AS likes
          ON likes.site_id = ${siteId}
          AND likes.entity_uid = targets."entityUid"
          AND likes.document_id = targets."documentId"
        GROUP BY targets."entityUid", targets."documentId"
      `) as unknown as Array<{ entityUid: string; documentId: string; likes: number | string }>
      return result.map((row) => ({ entityUid: row.entityUid, documentId: row.documentId, likes: Number(row.likes) }))
    },
    getPostState: postState,
    setLike: async (siteId, userId, entityUid, documentId, liked) => {
      const target = and(eq(cmsSocialLikes.siteId, siteId), eq(cmsSocialLikes.userId, userId), eq(cmsSocialLikes.entityUid, entityUid), eq(cmsSocialLikes.documentId, documentId))
      if (liked) await db().insert(cmsSocialLikes).values({ siteId, userId, entityUid, documentId }).onConflictDoNothing()
      else await db().delete(cmsSocialLikes).where(target)
      return postState(siteId, entityUid, documentId, userId)
    },
    listComments: async (siteId, entityUid, documentId, opts) => {
      if (opts.status === 'pending' && !opts.authorId) return []
      const conditions = [eq(cmsSocialComments.siteId, siteId), eq(cmsSocialComments.entityUid, entityUid), eq(cmsSocialComments.documentId, documentId), eq(cmsSocialComments.moderationStatus, opts.status)]
      if (opts.status === 'pending') conditions.push(eq(cmsSocialComments.authorId, opts.authorId!))
      const rows = await db().select().from(cmsSocialComments).where(and(...conditions)).orderBy(asc(cmsSocialComments.createdAt)).limit(Math.max(0, Math.min(100, opts.limit ?? 100)))
      return rows.map(hydrateComment)
    },
    createComment: async (input) => hydrateComment((await db().insert(cmsSocialComments).values({
      siteId: input.siteId, entityUid: input.entityUid, documentId: input.documentId, authorId: input.authorId,
      authorName: input.authorName, authorHandle: input.authorHandle, body: input.body, moderationStatus: 'pending',
    }).returning())[0]),
    listCommentsForModeration: async (siteId, status, limit = 100) => (await db().select().from(cmsSocialComments).where(and(eq(cmsSocialComments.siteId, siteId), eq(cmsSocialComments.moderationStatus, status))).orderBy(asc(cmsSocialComments.createdAt)).limit(Math.max(0, Math.min(500, limit)))).map(hydrateComment),
    moderateComment: async (siteId, commentId, status, moderatedBy) => {
      const row = (await db().update(cmsSocialComments).set({ moderationStatus: status, moderatedAt: new Date(), moderatedBy: moderatedBy ?? null }).where(and(eq(cmsSocialComments.siteId, siteId), eq(cmsSocialComments.id, commentId))).returning())[0]
      return row ? hydrateComment(row) : null
    },
    getProfileCounts: profileCounts,
    setFollow: async (siteId, followerId, followedId, follow) => {
      const target = and(eq(cmsSocialFollows.siteId, siteId), eq(cmsSocialFollows.followerId, followerId), eq(cmsSocialFollows.followedId, followedId))
      if (follow) await db().insert(cmsSocialFollows).values({ siteId, followerId, followedId }).onConflictDoNothing()
      else await db().delete(cmsSocialFollows).where(target)
      return profileCounts(siteId, followedId, followerId)
    },
    listFollowing: async (siteId, followerId) => (await db().select({ followedId: cmsSocialFollows.followedId })
      .from(cmsSocialFollows).where(and(eq(cmsSocialFollows.siteId, siteId), eq(cmsSocialFollows.followerId, followerId))))
      .map((row) => row.followedId),
  }
}
