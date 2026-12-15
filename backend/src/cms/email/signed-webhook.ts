import { createHmac } from 'node:crypto'
import { resolvePublicHttpTarget } from '../security/public-http-url.js'
import { isStrongBootstrapToken } from '../auth/bootstrap-security.js'
import { requestPinnedWebhook } from '../webhooks/webhook-pinned-transport.js'

export function signEmailWebhook(body: string, timestamp: string, secret: string): string {
  return 'sha256=' + createHmac('sha256', secret).update(timestamp + '.' + body).digest('hex')
}

/** Connect only to an address from the validated DNS answer. Redirects are never followed. */
export async function sendSignedEmailWebhook(rawUrl: string, body: string, secret: string, production: boolean): Promise<void> {
  if (!isStrongBootstrapToken(secret)) throw new Error('Email webhook signing is not configured')
  const controller = new AbortController()
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { controller.abort(); reject(new Error('Email webhook timed out')) }, 10000)
  })
  try {
    const target = await Promise.race([resolvePublicHttpTarget(rawUrl), timeout])
    if (production && target.url.protocol !== 'https:') throw new Error('Email webhook requires HTTPS')
    const timestamp = String(Math.floor(Date.now() / 1000))
    const status = await Promise.race([requestPinnedWebhook(target, {
      method: 'POST', body, signal: controller.signal,
      headers: { 'content-type': 'application/json', 'x-realstack-timestamp': timestamp,
        'x-realstack-signature': signEmailWebhook(body, timestamp, secret) },
    }), timeout])
    if (status < 200 || status >= 300) throw new Error('Email webhook rejected')
  } finally { clearTimeout(timer) }
}
