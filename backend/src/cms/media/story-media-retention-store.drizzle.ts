import { getSql } from '../../db/client.js'
import { markStoryMediaPurged, retryStoryMediaPurge } from './story-media-retention-finalize.drizzle.js'
import { storyExpiryTimestamp } from './story-media-retention-expiry.js'
import { MEDIA_REFERENCE_PREDICATE, STORY_MEDIA_REFERENCE_VALUES } from './story-media-retention-refs.js'
import type { StoryMediaRetentionItem, StoryMediaRetentionStore } from './story-media-retention-store.js'
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(n)))
const expiry = storyExpiryTimestamp("coalesce(d.data->>'expires-at',d.data->>'expiresAt')")
export function createDrizzleStoryMediaRetentionStore(): StoryMediaRetentionStore {
  return {
    enqueueDueStoryMedia: async (now, requestedLimit) => {
      const sql = `WITH due_docs AS (
        SELECT site_id,data FROM (
          SELECT d.site_id,d.data FROM cms_documents d
          WHERE d.entity_uid='story' AND d.deleted_at IS NOT NULL
            AND (d.data ? 'media' OR d.data ? 'imageUrl' OR d.data ? 'mediaUrl')
            AND EXISTS (SELECT 1 FROM LATERAL (${STORY_MEDIA_REFERENCE_VALUES}) ref
              JOIN cms_media m ON m.site_id=d.site_id AND (m.id::text=ref.value OR m.storage_key=ref.value)
              WHERE ref.value IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cms_story_media_retention q
                WHERE q.site_id=m.site_id AND q.media_id=m.id))
          ORDER BY d.deleted_at LIMIT $2
        ) deleted
        UNION ALL
        SELECT site_id,data FROM (
          SELECT d.site_id,d.data FROM cms_documents d
          WHERE d.entity_uid='story' AND d.status='published' AND d.deleted_at IS NULL
            AND (d.data ? 'media' OR d.data ? 'imageUrl' OR d.data ? 'mediaUrl')
          AND (${expiry} IS NULL OR ${expiry} <= $1::timestamptz)
            AND EXISTS (SELECT 1 FROM LATERAL (${STORY_MEDIA_REFERENCE_VALUES}) ref
              JOIN cms_media m ON m.site_id=d.site_id AND (m.id::text=ref.value OR m.storage_key=ref.value)
              WHERE ref.value IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cms_story_media_retention q
                WHERE q.site_id=m.site_id AND q.media_id=m.id))
          ORDER BY coalesce(d.data->>'expires-at',d.data->>'expiresAt') LIMIT $2
        ) expired
      ), refs AS (
        SELECT d.site_id, ref.value FROM due_docs d
        CROSS JOIN LATERAL (${STORY_MEDIA_REFERENCE_VALUES}) ref
        WHERE ref.value IS NOT NULL
      ), story_candidates AS (
        SELECT m.site_id,m.id,m.storage_key,m.created_at FROM refs r
        JOIN cms_media m ON m.site_id=r.site_id AND (m.id::text=r.value OR m.storage_key=r.value)
        WHERE NOT EXISTS (SELECT 1 FROM cms_story_media_retention q WHERE q.site_id=m.site_id AND q.media_id=m.id)
        ORDER BY m.created_at LIMIT $2
      ), candidates AS (
        SELECT * FROM story_candidates UNION ALL
        SELECT m.site_id,m.id,m.storage_key,m.created_at FROM cms_media m
        WHERE m.variants @> '{"storyScoped":true}'::jsonb
          AND (m.deleted_at IS NOT NULL OR m.created_at < $1::timestamptz - interval '24 hours')
          AND NOT EXISTS (SELECT 1 FROM cms_story_media_retention q WHERE q.site_id=m.site_id AND q.media_id=m.id)
        ORDER BY created_at LIMIT $2
      )
      INSERT INTO cms_story_media_retention (site_id,media_id,storage_key,run_after,updated_at)
      SELECT site_id,id,storage_key,$1::timestamptz,$1::timestamptz FROM candidates
      WHERE true ORDER BY created_at,site_id,id LIMIT $2
      ON CONFLICT (site_id,media_id) DO NOTHING
      RETURNING media_id`
      const rows = await getSql().unsafe<{ media_id: string }[]>(sql, [now.toISOString(), clamp(requestedLimit, 1, 500)])
      return rows.length
    },
    claimExpiredStoryMedia: async (now, requestedLimit, requestedLeaseSec) => {
      const at = now.toISOString(), limit = clamp(requestedLimit, 1, 100), lease = clamp(requestedLeaseSec, 30, 3600)
      return getSql().begin(async (tx) => {
        await tx`SET TRANSACTION ISOLATION LEVEL SERIALIZABLE`
        const due = await tx<{ site_id: string; media_id: string; storage_key: string; attempts: number }[]>`
          SELECT site_id,media_id,storage_key,attempts FROM cms_story_media_retention
          WHERE purged_at IS NULL AND run_after <= ${at}::timestamptz
            AND (lease_until IS NULL OR lease_until <= ${at}::timestamptz)
          ORDER BY run_after,site_id,media_id LIMIT ${limit} FOR UPDATE SKIP LOCKED`
        const claimed: StoryMediaRetentionItem[] = []
        for (const row of due) {
          const refPredicate = MEDIA_REFERENCE_PREDICATE
            .replaceAll('m.id', 'coalesce(m.id, $2::uuid)')
            .replaceAll('m.url', "coalesce(m.url, '/api/v1/media/' || $3)")
            .replaceAll('m.storage_key', 'coalesce(m.storage_key, $3)')
          const expiry = storyExpiryTimestamp("coalesce(d.data->>'expires-at',d.data->>'expiresAt')")
          const checkSql = `SELECT EXISTS (SELECT 1 FROM cms_documents d
            LEFT JOIN cms_media m ON m.site_id=$1::uuid AND m.id=$2::uuid
            WHERE d.deleted_at IS NULL AND (d.site_id<>$1::uuid OR d.entity_uid<>'story' OR
              d.status<>'published' OR ${expiry} > $4::timestamptz
            ) AND ${refPredicate}) AS referenced`
          const referenced = await tx.unsafe<{ referenced: boolean }[]>(checkSql, [row.site_id, row.media_id, row.storage_key, at])
          if (referenced[0]?.referenced) {
            await tx`UPDATE cms_story_media_retention SET run_after=${new Date(now.getTime() + 15 * 60_000)},
              lease_until=NULL,last_error_code='MEDIA_REFERENCED',updated_at=${at}::timestamptz
              WHERE site_id=${row.site_id}::uuid AND media_id=${row.media_id}::uuid`
            continue
          }
          await tx`UPDATE cms_media SET deleted_at=coalesce(deleted_at,${at}::timestamptz),
            variants=variants || '{"storyScoped":true}'::jsonb WHERE site_id=${row.site_id}::uuid AND id=${row.media_id}::uuid`
          await tx`UPDATE cms_story_media_retention SET lease_until=${new Date(now.getTime() + lease * 1000)},
            attempts=attempts+1,last_error_code=NULL,updated_at=${at}::timestamptz
            WHERE site_id=${row.site_id}::uuid AND media_id=${row.media_id}::uuid`
          claimed.push({ siteId: row.site_id, mediaId: row.media_id, storageKey: row.storage_key, attempts: row.attempts + 1 })
        }
        return claimed
      })
    },
    markStoryMediaPurged,
    retryStoryMediaPurge,
  }
}
