import { createHmac, randomUUID } from 'node:crypto'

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
  recordDlq?: (input: {
    siteId: string | null
    refId: string
    eventType: string
    payload: Record<string, unknown>
    attempts: number
    lastError: string | null
  }) => Promise<void>
}

export function sign(secret: string, body: string, ts: number): string {
  return `t=${ts},v1=${createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex')}`
}

export function buildWebhookEnvelope(payload: WebhookDeliverPayload): { body: string; eventRecord: Record<string, unknown> } {
  const body = JSON.stringify({
    id: randomUUID(),
    type: payload.event.type,
    occurredAt: payload.event.occurredAt ?? new Date().toISOString(),
    siteId: payload.event.siteId,
    documentId: payload.event.documentId ?? null,
    entityUid: payload.event.entityUid ?? null,
    payload: payload.event.payload ?? {},
  })
  return { body, eventRecord: JSON.parse(body) as Record<string, unknown> }
}
