import { createHmac, randomUUID } from 'node:crypto'
import { Worker, type Job } from 'bullmq'
import { eq } from 'drizzle-orm'
import { redisConnection } from '../config/redis.js'
import { getDb } from '../db/client.js'
import { cmsWebhookDeliveries, cmsWebhooks } from '../db/schema.js'

export const WEBHOOK_DELIVER_QUEUE = 'cms-webhook-deliver'
export const MAX_WEBHOOK_ATTEMPTS = 5

export interface WebhookDeliverPayload {
  webhookId: string
  event: { type: string; siteId: string | null; documentId?: string; entityUid?: string; payload?: Record<string, unknown>; occurredAt?: string }
  attempt: number
}

export interface WebhookDeliverDeps {
  findWebhook: (id: string) => Promise<{ id: string; url: string; secret: string; enabled: boolean; headersJson: unknown } | null>
  recordDelivery: (input: {
    webhookId: string
    eventType: string
    payload: Record<string, unknown>
    statusCode: number | null
    latencyMs: number
    attempt: number
    delivered: boolean
    error: string | null
  }) => Promise<void>
  fetchImpl: typeof fetch
  enqueueRetry?: (payload: WebhookDeliverPayload, nextAttempt: number) => Promise<void>
}

function sign(secret: string, body: string, ts: number): string {
  return `t=${ts},v1=${createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex')}`
}

/** Backoff identique au backend : 30 s, 1 min, 2 min, 4 min, 8 min (plafond 15 min). */
export function retryDelayMs(attempt: number): number {
  return Math.min(30_000 * 2 ** (attempt - 1), 15 * 60_000)
}

/** Re-livraison asynchrone d'un webhook (retry) avec signature HMAC fraîche et livraison journalisée. */
export async function runWebhookDelivery(deps: WebhookDeliverDeps, payload: WebhookDeliverPayload): Promise<void> {
  if (payload.attempt > MAX_WEBHOOK_ATTEMPTS) return
  const hook = await deps.findWebhook(payload.webhookId)
  if (!hook || !hook.enabled) return
  const body = JSON.stringify({
    id: randomUUID(),
    type: payload.event.type,
    occurredAt: payload.event.occurredAt ?? new Date().toISOString(),
    siteId: payload.event.siteId,
    documentId: payload.event.documentId ?? null,
    entityUid: payload.event.entityUid ?? null,
    payload: payload.event.payload ?? {},
  })
  const ts = Math.floor(Date.now() / 1000)
  const started = Date.now()
  const headers = (hook.headersJson ?? {}) as Record<string, string>
  try {
    const res = await deps.fetchImpl(hook.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-realstack-signature': sign(hook.secret, body, ts), 'x-realstack-event': payload.event.type, 'x-realstack-delivery-attempt': String(payload.attempt), ...headers },
      body,
    })
    await deps.recordDelivery({
      webhookId: hook.id,
      eventType: payload.event.type,
      payload: JSON.parse(body) as Record<string, unknown>,
      statusCode: res.status,
      latencyMs: Date.now() - started,
      attempt: payload.attempt,
      delivered: res.ok,
      error: res.ok ? null : `HTTP ${res.status}`,
    })
    if (!res.ok && payload.attempt < MAX_WEBHOOK_ATTEMPTS) await deps.enqueueRetry?.(payload, payload.attempt + 1)
  } catch (error) {
    await deps.recordDelivery({
      webhookId: hook.id,
      eventType: payload.event.type,
      payload: JSON.parse(body) as Record<string, unknown>,
      statusCode: null,
      latencyMs: Date.now() - started,
      attempt: payload.attempt,
      delivered: false,
      error: error instanceof Error ? error.message : String(error),
    })
    if (payload.attempt < MAX_WEBHOOK_ATTEMPTS) await deps.enqueueRetry?.(payload, payload.attempt + 1)
  }
}

/** Deps réels Drizzle + BullMQ. */
export function createRealWebhookDeliverDeps(): WebhookDeliverDeps {
  return {
    findWebhook: async (id) => {
      const [row] = await getDb().select().from(cmsWebhooks).where(eq(cmsWebhooks.id, id)).limit(1)
      return row ?? null
    },
    recordDelivery: async (input) => {
      await getDb().insert(cmsWebhookDeliveries).values(input)
    },
    fetchImpl: fetch,
  }
}

/** Démarre le worker BullMQ cms-webhook-deliver (retries signés). */
export function startWebhookDeliverWorker(): Worker<WebhookDeliverPayload> {
  const deps = createRealWebhookDeliverDeps()
  const worker = new Worker<WebhookDeliverPayload>(
    WEBHOOK_DELIVER_QUEUE,
    async (job: Job<WebhookDeliverPayload>) => {
      await runWebhookDelivery(deps, job.data)
    },
    { connection: redisConnection(), concurrency: 4 }
  )
  worker.on('failed', (job, error) => console.error(`❌ webhook ${job?.data.webhookId ?? '?'} :`, error.message))
  return worker
}
