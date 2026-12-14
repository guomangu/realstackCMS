export interface StoryViewStore {
  markSeen(siteId: string, storyId: string, viewerId: string): Promise<void>
  listSeenStoryIds(siteId: string, viewerId: string, storyIds: string[]): Promise<string[]>
}

export function createMemoryStoryViewStore(): StoryViewStore {
  const views = new Set<string>()
  const key = (siteId: string, storyId: string, viewerId: string) => JSON.stringify([siteId, storyId, viewerId])
  return {
    markSeen: async (siteId, storyId, viewerId) => { views.add(key(siteId, storyId, viewerId)) },
    listSeenStoryIds: async (siteId, viewerId, storyIds) => storyIds.filter(id => views.has(key(siteId, id, viewerId))),
  }
}
