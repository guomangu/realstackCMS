import { pruneRetention, type RetentionStore } from '../core/retention.js'
export const RETENTION_DAYS = 90
export const AUDIT_RETENTION_DAYS = 365
export function runRetentionWorker(store: RetentionStore, now = new Date()) {
  return pruneRetention(store, now, RETENTION_DAYS, AUDIT_RETENTION_DAYS)
}
