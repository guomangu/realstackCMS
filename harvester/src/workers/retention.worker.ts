import { pruneRetention, type RetentionStore } from '../core/retention.js'
import type { createCronScheduler } from '../core/cron-scheduler.js'
export const RETENTION_DAYS = 90
export const AUDIT_RETENTION_DAYS = 365
export function runRetentionWorker(store: RetentionStore, now = new Date()) {
  return pruneRetention(store, now, RETENTION_DAYS, AUDIT_RETENTION_DAYS)
}
export function registerRetentionJobs(scheduler: ReturnType<typeof createCronScheduler>, store: RetentionStore, publishCheck: () => Promise<void>) {
  scheduler.register('content-retention', { cronExpr: '0 2 * * *', task: async () => { await runRetentionWorker(store) } })
  scheduler.register('scheduled-publish-check', { cronExpr: '* * * * *', task: publishCheck })
}
