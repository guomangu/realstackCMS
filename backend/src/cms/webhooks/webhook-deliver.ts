import { signWebhookPayload } from './webhook-signer.js'
import { resolvePublicHttpTarget, type PublicAddressLookup } from '../security/public-http-url.js'
import type { WebhookDef } from './webhook.types.js'
import { requestPinnedWebhook, type PinnedWebhookRequest, type PinnedWebhookRequestImpl } from './webhook-pinned-transport.js'

export interface DeliverResult {
  delivered: boolean
  statusCode: number | null
  latencyMs: number
  error: string | null
}

export interface DeliverDeps {
  /** Test-only fetch seam; the production default always uses the pinned HTTP transport. */
  fetchImpl?: typeof fetch
  lookupImpl?: PublicAddressLookup
  requestImpl?: PinnedWebhookRequestImpl
  timeoutMs?: number
  now?: () => number
}

/**
 * Livre un événement à un webhook : POST signé HMAC-SHA256
 * (`X-RealStack-Signature`, `X-RealStack-Event`), timeout 10 s par défaut.
 */
export async function deliverToWebhook(
  webhook: WebhookDef,
  eventType: string,
  payload: string,
  attempt: number,
  deps: DeliverDeps = {}
): Promise<DeliverResult> {
  const timeoutMs = deps.timeoutMs ?? 10_000
  const now = deps.now ?? Date.now
  const ts = Math.floor(now() / 1000)
  const signature = signWebhookPayload(webhook.secret, payload, ts)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const started = now()
  try {
    const target = await resolvePublicHttpTarget(webhook.url, { resolveDns: deps.fetchImpl === undefined, lookupImpl: deps.lookupImpl })
    const init: PinnedWebhookRequest = {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-realstack-signature': signature,
        'x-realstack-event': eventType,
        'x-realstack-delivery-attempt': String(attempt),
        ...webhook.headers,
      },
      body: payload,
      signal: controller.signal,
    }
    const statusCode = deps.fetchImpl
      ? (await deps.fetchImpl(target.url, { ...init, redirect: 'error' })).status
      : await (deps.requestImpl ?? requestPinnedWebhook)(target, init)
    const delivered = statusCode >= 200 && statusCode < 300
    return { delivered, statusCode, latencyMs: now() - started, error: delivered ? null : `HTTP ${statusCode}` }
  } catch (error) {
    return { delivered: false, statusCode: null, latencyMs: now() - started, error: error instanceof Error ? error.message : String(error) }
  } finally {
    clearTimeout(timer)
  }
}
