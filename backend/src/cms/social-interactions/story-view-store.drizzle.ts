import { and, eq, inArray } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsSocialStoryViews } from '../../db/schema/social-story-views.js'

export interface DrizzleStoryViewStore {
  markSeen(siteId: string, storyId: string, viewerId: string): Promise<void>
  listSeenStoryIds(siteId: string, viewerId: string, storyIds: string[]): Promise<string[]>
}

export function createDrizzleStoryViewStore(): DrizzleStoryViewStore {
  return {
    markSeen: async (siteId, storyId, viewerId) => {
      await getDb().insert(cmsSocialStoryViews).values({ siteId, storyDocumentId: storyId, viewerId }).onConflictDoNothing()
    },
    listSeenStoryIds: async (siteId, viewerId, storyIds) => {
      if (!storyIds.length) return []
      const rows = await getDb().select({ storyId: cmsSocialStoryViews.storyDocumentId })
        .from(cmsSocialStoryViews)
        .where(and(eq(cmsSocialStoryViews.siteId, siteId), eq(cmsSocialStoryViews.viewerId, viewerId), inArray(cmsSocialStoryViews.storyDocumentId, storyIds)))
      return rows.map(({ storyId }) => storyId)
    },
  }
}
