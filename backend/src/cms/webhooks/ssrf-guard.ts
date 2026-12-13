import { isIP } from 'node:net'
import { promises as dns } from 'node:dns'
import { ApiError } from '../../lib/errors.js'
import { isPublicIpAddress } from '../security/public-http-url.js'

export interface IpResolver {
  resolve4: (host: string) => Promise<string[]>
  resolve6?: (host: string) => Promise<string[]>
}

/** Vrai si l'IP est publique (bloque loopback, privées, link-local, CGNAT, doc, multicast, IPv6 ULA/loopback). */
export function isPublicIp(ip: string): boolean {
  const value = ip.trim()
  return isIP(value) !== 0 && isPublicIpAddress(value)
}

function defaultResolver(): IpResolver {
  return { resolve4: (h) => dns.resolve4(h), resolve6: (h) => dns.resolve6(h) }
}

type FamilyResolution = { ips: string[]; failed: boolean }

function isNoRecordsError(error: unknown): boolean {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  return code === 'ENODATA' || code === 'EAI_NODATA'
}

async function resolveFamily(resolve: ((host: string) => Promise<string[]>) | undefined, host: string): Promise<FamilyResolution> {
  if (!resolve) return { ips: [], failed: false }
  try { return { ips: await resolve(host), failed: false } }
  catch (error) { return { ips: [], failed: !isNoRecordsError(error) } }
}

/**
 * Garde SSRF : n'accepte que http(s) vers une IP publique (résolution DNS incluse,
 * anti rebinding DNS : toutes les IP résolues doivent être publiques).
 */
export async function assertPublicHttpUrl(raw: string, deps: { resolver?: IpResolver } = {}): Promise<URL> {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new ApiError(400, 'INVALID_URL', `URL invalide : "${raw.slice(0, 120)}".`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ApiError(400, 'INVALID_URL_PROTOCOL', 'Seuls http: et https: sont autorisés.')
  }
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host)) {
    if (!isPublicIp(host)) throw new ApiError(400, 'SSRF_BLOCKED', `IP interdite : ${host}.`)
    return url
  }
  const resolver = deps.resolver ?? defaultResolver()
  const [v4, v6] = await Promise.all([
    resolveFamily((name) => resolver.resolve4(name), host),
    resolveFamily(resolver.resolve6 ? (name) => resolver.resolve6!(name) : undefined, host),
  ])
  const ips = [...v4.ips, ...v6.ips]
  if (ips.length === 0) throw new ApiError(400, 'SSRF_UNRESOLVABLE', `Hôte non résoluble : ${host}.`)
  for (const ip of ips) {
    if (!isPublicIp(ip)) throw new ApiError(400, 'SSRF_BLOCKED', `${host} résout vers une IP privée/interdite (${ip}).`)
  }
  if (v4.failed || v6.failed) throw new ApiError(400, 'SSRF_UNRESOLVABLE', `Résolution DNS incomplète : ${host}.`)
  return url
}
