import { getSql } from '../../db/client.js'

export async function markStoryMediaPurged(siteId: string, mediaId: string): Promise<void> {
  await getSql()`UPDATE cms_story_media_retention SET purged_at=now(),lease_until=NULL,
    last_error_code=NULL,updated_at=now() WHERE site_id=${siteId}::uuid AND media_id=${mediaId}::uuid`
}

export async function retryStoryMediaPurge(siteId: string, mediaId: string, nextAttemptAt: Date, errorCode: string): Promise<void> {
  const allowed = ['STORAGE_DELETE_FAILED', 'VARIANT_DELETE_FAILED', 'CACHE_DELETE_FAILED']
  const code = allowed.includes(errorCode) ? errorCode : 'STORAGE_DELETE_FAILED'
  const at = Number.isFinite(nextAttemptAt.getTime()) ? nextAttemptAt : new Date(Date.now() + 60_000)
  await getSql()`UPDATE cms_story_media_retention SET run_after=${at},lease_until=NULL,
    last_error_code=${code},updated_at=now()
    WHERE site_id=${siteId}::uuid AND media_id=${mediaId}::uuid AND purged_at IS NULL`
}
