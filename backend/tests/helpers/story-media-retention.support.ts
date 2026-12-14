import { processStoryMediaRetentionBatch, type StoryMediaRetentionDeps } from '../../src/cms/media/story-media-retention-worker.js'

export type RetentionCandidate = { siteId: string; mediaId: string; storageKey: string; attempts: number }
type Hooks = {
  storage?: (key: string) => Promise<void>
  variants?: (key: string) => Promise<void>
  finalize?: (siteId: string, mediaId: string) => Promise<void>
}
const config = { everyMs: 60_000, batchSize: 25 }

export function createRetentionHarness(claims: RetentionCandidate[][], hooks: Hooks = {}) {
  const events: string[] = []
  const store = {
    enqueueDueStoryMedia: async (now: Date, limit: number) => { events.push(`enqueue:${now.toISOString()}:${limit}`); return 0 },
    claimExpiredStoryMedia: async (now: Date, limit: number, leaseSec: number) => {
      events.push(`claim:${now.toISOString()}:${limit}:${leaseSec}`); return claims.shift() ?? []
    },
    markStoryMediaPurged: async (siteId: string, mediaId: string) => {
      events.push(`finalize:${siteId}:${mediaId}`); await hooks.finalize?.(siteId, mediaId); events.push(`purged:${siteId}:${mediaId}`)
    },
    retryStoryMediaPurge: async (siteId: string, mediaId: string, next: Date, code: string) => {
      events.push(`retry:${siteId}:${mediaId}:${next.toISOString()}:${code}`)
    },
  }
  const storage = { delete: async (key: string) => { events.push(`storage:${key}`); await hooks.storage?.(key) } }
  const deps = {
    store: store as never, storage: storage as never,
    deleteVariants: async (key: string) => { events.push(`variants:${key}`); await hooks.variants?.(key) },
  } as StoryMediaRetentionDeps
  return { deps, events, run: (now: Date) => processStoryMediaRetentionBatch(deps, config, now) }
}
