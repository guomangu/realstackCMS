import { createHmac } from 'node:crypto'
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { resolvePublicHttpTarget } from '../security/public-http-url.js'
import { isStrongBootstrapToken } from '../auth/bootstrap-security.js'

export function signEmailWebhook(body: string, timestamp: string, secret: string): string {
  return 'sha256=' + createHmac('sha256', secret).update(timestamp + '.' + body).digest('hex')
}

/** Connect only to an address from the validated DNS answer. Redirects are never followed. */
export async function sendSignedEmailWebhook(rawUrl: string, body: string, secret: string, production: boolean): Promise<void> {
  if (!isStrongBootstrapToken(secret)) throw new Error('Email webhook signing is not configured')
  const { url, addresses } = await resolvePublicHttpTarget(rawUrl)
  if (production && url.protocol !== 'https:') throw new Error('Email webhook requires HTTPS')
  const target = addresses[0]
  if (!target) throw new Error('Email webhook address unavailable')
  const timestamp = String(Math.floor(Date.now() / 1000))
  const request = url.protocol === 'https:' ? httpsRequest : httpRequest
  await new Promise<void>((resolve, reject) => {
    const req = request(url, {
      method: 'POST', agent: false,
      lookup: (_host, _options, callback) => callback(null, target.address, target.family),
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body),
        'x-realstack-timestamp': timestamp, 'x-realstack-signature': signEmailWebhook(body, timestamp, secret) },
    }, (res) => {
      const status = res.statusCode ?? 0
      res.destroy()
      if (status >= 200 && status < 300) resolve()
      else reject(new Error('Email webhook rejected'))
    })
    req.setTimeout(10000, () => req.destroy(new Error('Email webhook timed out')))
    req.on('error', () => reject(new Error('Email webhook failed')))
    req.end(body)
  })
}
