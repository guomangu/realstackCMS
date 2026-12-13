import { request as httpRequest, type RequestOptions as HttpOptions } from 'node:http'
import { request as httpsRequest, type RequestOptions as HttpsOptions } from 'node:https'
import { isIP } from 'node:net'
import type { PublicIpAddress, ValidatedPublicHttpTarget } from '../security/public-http-url.js'

export interface PinnedWebhookRequest {
  method: string
  headers: Record<string, string>
  body: string
  signal: AbortSignal
}
export type PinnedWebhookRequestImpl = (target: ValidatedPublicHttpTarget, init: PinnedWebhookRequest) => Promise<number>
type LookupFunction = NonNullable<HttpOptions['lookup']>
type LookupAddress = { address: string; family: number }

/** Supplies only the addresses checked by resolvePublicHttpTarget; no DNS lookup occurs here. */
export function createPinnedLookup(addresses: readonly PublicIpAddress[]): LookupFunction {
  const pinned: LookupAddress[] = addresses.map(({ address, family }) => ({ address, family }))
  return (hostname, options, callback) => {
    const requestedFamily = typeof options === 'number' ? options : options.family
    const matches = pinned.filter(({ family }) => !requestedFamily || family === requestedFamily)
    if (!matches.length) return callback(Object.assign(new Error(`No validated address for ${hostname}`), { code: 'EAI_ADDRFAMILY' }), '', 0)
    if (typeof options === 'object' && options.all) return callback(null, matches)
    const first = matches[0]
    return callback(null, first.address, first.family)
  }
}

type PinnedOptions = HttpOptions & { servername?: string }
export function createPinnedRequestOptions(target: ValidatedPublicHttpTarget, init: PinnedWebhookRequest): PinnedOptions {
  const headers = Object.fromEntries(Object.entries(init.headers).filter(([key]) => !['host', 'content-length'].includes(key.toLowerCase())))
  headers.host = target.url.host
  headers['content-length'] = String(Buffer.byteLength(init.body))
  const hostname = target.url.hostname.replace(/^\[|\]$/g, '')
  return {
    agent: false, method: init.method, headers, signal: init.signal, lookup: createPinnedLookup(target.addresses),
    ...(target.url.protocol === 'https:' && !isIP(hostname) ? { servername: hostname } : {}),
  }
}

/** Sends to the validated IP while retaining the URL hostname for Host and TLS SNI. */
export const requestPinnedWebhook: PinnedWebhookRequestImpl = (target, init) => new Promise((resolve, reject) => {
  const options = createPinnedRequestOptions(target, init)
  const onResponse = (response: import('node:http').IncomingMessage) => {
    const status = response.statusCode ?? 0
    const redirect = [301, 302, 303, 307, 308].includes(status) && Boolean(response.headers.location)
    response.resume()
    response.once('error', reject)
    response.once('end', () => redirect ? reject(new Error('Webhook redirects are not allowed')) : resolve(status))
  }
  const request = target.url.protocol === 'https:'
    ? httpsRequest(target.url, options as HttpsOptions, onResponse)
    : httpRequest(target.url, options, onResponse)
  request.once('error', reject)
  request.end(init.body)
})
