import { Queue } from 'bullmq'
import { and, eq, isNull, lt } from 'drizzle-orm'
import { redisConnection } from '../config/redis.js'
import { getDb } from '../db/client.js'
import { cmsDocuments } from '../db/schema.js'
import { SCHEDULED_PUBLISH_QUEUE, type ScheduledPublishPayload } from './scheduled-publish.worker.js'
export async function enqueueDueScheduledPublishes(now = new Date()): Promise<void> {
  const queue = new Queue<ScheduledPublishPayload>(SCHEDULED_PUBLISH_QUEUE, { connection: redisConnection() })
  try {
    const rows = await getDb().select().from(cmsDocuments).where(and(eq(cmsDocuments.status, 'scheduled'), lt(cmsDocuments.scheduledAt, now), isNull(cmsDocuments.deletedAt)))
    for (const row of rows) await queue.add('publish', { docId: row.id, siteId: row.siteId }, { jobId: `scheduled-${row.id}-${row.version}` })
  } finally { await queue.close() }
}
