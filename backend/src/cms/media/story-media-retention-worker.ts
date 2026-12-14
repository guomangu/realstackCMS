import { Queue, Worker, type Job } from 'bullmq'
import { redisConnection } from '../../lib/env.js'
import { queueName } from '../../lib/queue.js'
import { deleteMediaVariants } from './variant-cache.js'
import type { StoryMediaRetentionStore } from './story-media-retention-store.js'
import type { StorageDriver } from './storage-driver.js'

const QUEUE = 'cms-story-media-retention', JOB = 'purge-expired', SCHEDULER = 'story-media-retention-v1'
const RETRY_BASE_MS = 30_000, RETRY_MAX_MS = 6 * 60 * 60 * 1000, CLAIM_LEASE_SEC = 3600
const MEDIA_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.[a-z0-9]{0,7})?$/i
export interface StoryMediaRetentionDeps { store: StoryMediaRetentionStore; storage: StorageDriver; deleteVariants?: (key: string) => Promise<void> }
export interface StoryMediaRetentionConfig { everyMs: number; batchSize: number }
const boundedEnv = (key: string, fallback: number, min: number, max: number) => {
  const raw = process.env[key]?.trim(); if (!raw) return fallback
  const value = Number(raw)
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${key} must be ${min}..${max}`)
  return value
}
export function storyMediaRetentionConfig(): StoryMediaRetentionConfig {
  return { everyMs: boundedEnv('CMS_STORY_MEDIA_RETENTION_INTERVAL_MS', 900_000, 60_000, 86_400_000), batchSize: boundedEnv('CMS_STORY_MEDIA_RETENTION_BATCH_SIZE', 25, 1, 100) }
}
const retryAt = (now: Date, attempts: number) => new Date(now.getTime() + Math.min(RETRY_BASE_MS * 2 ** Math.max(0, attempts - 1), RETRY_MAX_MS))

export async function processStoryMediaRetentionBatch(deps: StoryMediaRetentionDeps, config = storyMediaRetentionConfig(), now = new Date()) {
  await deps.store.enqueueDueStoryMedia(now, config.batchSize)
  const claimed = await deps.store.claimExpiredStoryMedia(now, config.batchSize, CLAIM_LEASE_SEC)
  let purged = 0, retried = 0
  for (const media of claimed) {
    let errorCode = 'STORAGE_DELETE_FAILED'
    try {
      if (!MEDIA_KEY.test(media.storageKey)) { errorCode = 'STORAGE_KEY_INVALID'; throw new Error('invalid key') }
      await deps.storage.delete(media.storageKey)
      errorCode = 'VARIANT_DELETE_FAILED'; await (deps.deleteVariants ?? deleteMediaVariants)(media.storageKey)
      errorCode = 'PURGE_FINALIZE_FAILED'; await deps.store.markStoryMediaPurged(media.siteId, media.mediaId); purged++
    } catch {
      await deps.store.retryStoryMediaPurge(media.siteId, media.mediaId, retryAt(now, media.attempts), errorCode)
        .catch(() => console.warn('[stories] retention retry state update failed'))
      retried++
    }
  }
  return { claimed: claimed.length, purged, retried }
}

export function startStoryMediaRetentionWorker(deps: StoryMediaRetentionDeps) {
  const config = storyMediaRetentionConfig(), queue = new Queue(queueName(QUEUE), {
    connection: redisConnection(), defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 2_000 }, removeOnComplete: { count: 100 }, removeOnFail: { count: 500 } },
  })
  const worker = new Worker(queueName(QUEUE), async (job: Job) => {
    if (job.name === JOB) await processStoryMediaRetentionBatch(deps, config)
  }, { connection: redisConnection(), concurrency: 1 })
  let stopped = false, registered = false, registration: Promise<void> | undefined, timer: NodeJS.Timeout | undefined
  const register = () => {
    if (stopped || registered || registration) return
    registration = queue.upsertJobScheduler(SCHEDULER, { every: config.everyMs }, { name: JOB, data: {} })
      .then(() => { registered = true })
      .catch(() => {
        if (stopped) return
        console.warn('[stories] retention scheduler registration failed')
        timer = setTimeout(() => { registration = undefined; register() }, 30_000)
        timer.unref()
      })
  }
  queue.on('error', () => console.error('[stories] retention queue connection failed'))
  worker.on('error', () => console.error('[stories] retention worker connection failed'))
  worker.on('failed', () => console.error('[stories] retention scheduled batch failed'))
  worker.on('ready', register); register()
  return { worker, close: async () => {
    stopped = true; if (timer) clearTimeout(timer)
    try { await worker.close() } finally {
      await registration?.catch(() => undefined)
      if (timer) clearTimeout(timer)
      await queue.close()
    }
  } }
}
