export interface StoryMediaRetentionItem {
  siteId: string
  mediaId: string
  storageKey: string
  attempts: number
}

export interface StoryMediaRetentionStore {
  enqueueDueStoryMedia(now: Date, limit: number): Promise<number>
  claimExpiredStoryMedia(now: Date, limit: number, leaseSec: number): Promise<StoryMediaRetentionItem[]>
  markStoryMediaPurged(siteId: string, mediaId: string): Promise<void>
  retryStoryMediaPurge(siteId: string, mediaId: string, nextAttemptAt: Date, errorCode: string): Promise<void>
}
