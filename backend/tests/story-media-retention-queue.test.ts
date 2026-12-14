import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { Queue } from 'bullmq'
import test from 'node:test'
import { closeDb, getSql } from '../src/db/client.js'
import { runMigrations } from '../src/db/migrate.js'
import { createDrizzleStoryMediaRetentionStore } from '../src/cms/media/story-media-retention-store.drizzle.js'
import { startStoryMediaRetentionWorker } from '../src/cms/media/story-media-retention-worker.js'
import { redisConnection } from '../src/lib/env.js'
import { queueName } from '../src/lib/queue.js'

const ready = Boolean(process.env.DATABASE_URL && process.env.REDIS_URL), queueKey = queueName('cms-story-media-retention')
test('real BullMQ worker consumes the scheduled queue job and purges a PostgreSQL candidate', { skip: !ready && 'DATABASE_URL et REDIS_URL requis (stack de test isolée)', timeout: 30_000 }, async () => {
  const originalRedis = process.env.REDIS_URL, originalInterval = process.env.CMS_STORY_MEDIA_RETENTION_INTERVAL_MS
  const redis = new URL(originalRedis!); redis.pathname = '/15'; process.env.REDIS_URL = redis.toString()
  process.env.CMS_STORY_MEDIA_RETENTION_INTERVAL_MS = '60000'
  await runMigrations()
  const sql = getSql(), id = randomUUID(), slug = `p58-queue-${id.slice(0, 8)}`, key = `${id}.png`, jobId = `p58-${id}`
  let siteId = '', typeId = '', retention: ReturnType<typeof startStoryMediaRetentionWorker> | undefined
  let queue: Queue | undefined
  const effects: string[] = []
  try {
    const [site] = await sql`INSERT INTO cms_sites (slug,name,status) VALUES (${slug},${slug},'published') RETURNING id`
    siteId = String(site.id)
    const [type] = await sql`INSERT INTO cms_entity_types (site_id,uid,display_name,singular_name,plural_name) VALUES (${siteId},'story','Story','Story','Stories') RETURNING id`
    typeId = String(type.id)
    const [media] = await sql`INSERT INTO cms_media (site_id,filename,mime_type,size_bytes,storage_key,url,variants) VALUES (${siteId},${key},'image/png',12,${key},${`/api/v1/media/${key}`},'{}'::jsonb) RETURNING id`
    const expiresAt = new Date(Date.now() - 60_000).toISOString()
    await sql`INSERT INTO cms_documents (site_id,entity_type_id,entity_uid,status,data) VALUES (${siteId},${typeId},'story','published',${sql.json({ media: String(media.id), 'expires-at': expiresAt })}::jsonb)`
    queue = new Queue(queueKey, { connection: redisConnection() })
    retention = startStoryMediaRetentionWorker({
      store: createDrizzleStoryMediaRetentionStore(),
      storage: { delete: async (storageKey: string) => { effects.push(`storage:${storageKey}`) } } as never,
      deleteVariants: async (storageKey) => { effects.push(`variants:${storageKey}`) },
    })
    await queue.waitUntilReady(); await retention.worker.waitUntilReady()
    const completed = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('BullMQ retention job timed out')), 20_000)
      retention!.worker.on('completed', (job) => { if (job.id === jobId) { clearTimeout(timer); resolve() } })
      retention!.worker.on('failed', (job, error) => { if (job?.id === jobId) { clearTimeout(timer); reject(error) } })
    })
    await queue.add('purge-expired', {}, { jobId }); await completed
    assert.deepEqual(effects, [`storage:${key}`, `variants:${key}`])
    const [row] = await sql`SELECT purged_at FROM cms_story_media_retention WHERE site_id=${siteId} AND media_id=${media.id}`
    assert.ok(row.purged_at)
  } finally {
    await retention?.close()
    if (queue) {
      await queue.removeJobScheduler('story-media-retention-v1').catch(() => undefined)
      await queue.obliterate({ force: true }).catch(() => undefined)
      await queue.close()
    }
    if (siteId) {
      await sql`DELETE FROM cms_story_media_retention WHERE site_id=${siteId}`
      await sql`DELETE FROM cms_documents WHERE site_id=${siteId}`; await sql`DELETE FROM cms_media WHERE site_id=${siteId}`
      if (typeId) await sql`DELETE FROM cms_entity_types WHERE site_id=${siteId}`
      await sql`DELETE FROM cms_sites WHERE id=${siteId}`
    }
    await closeDb()
    if (originalRedis === undefined) delete process.env.REDIS_URL; else process.env.REDIS_URL = originalRedis
    if (originalInterval === undefined) delete process.env.CMS_STORY_MEDIA_RETENTION_INTERVAL_MS
    else process.env.CMS_STORY_MEDIA_RETENTION_INTERVAL_MS = originalInterval
  }
})
