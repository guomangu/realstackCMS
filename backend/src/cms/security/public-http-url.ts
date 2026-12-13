import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

function isPrivateIpv4(host: string): boolean {
  const octets = host.split('.').map(Number)
  const [a, b] = octets
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168)) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0 && octets[2] === 113)
}

function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) return isPrivateIpv4(address)
  if (isIP(address) !== 6) return true
  const host = address.toLowerCase()
  return host === '::' || host === '::1' || host.startsWith('fc') || host.startsWith('fd') ||
    host.startsWith('fe8') || host.startsWith('fe9') || host.startsWith('fea') ||
    host.startsWith('feb') || host.startsWith('ff') || host.startsWith('::ffff:') ||
    host.startsWith('2001:db8:') || !/^([23])[0-9a-f]{3}:/i.test(host)
}

/** Shared classification for a literal or DNS-resolved address. */
export function isPublicIpAddress(address: string): boolean {
  return !isPrivateAddress(address)
}

export interface PublicIpAddress { address: string; family: 4 | 6 }
export interface ValidatedPublicHttpTarget { url: URL; addresses: readonly PublicIpAddress[] }
export type PublicAddressLookup = (hostname: string) => Promise<PublicIpAddress[]>
const systemLookup: PublicAddressLookup = async (host) =>
  (await lookup(host, { all: true, verbatim: true })).map(({ address, family }) => ({ address, family: family as 4 | 6 }))

export async function resolvePublicHttpTarget(
  value: string,
  options: { resolveDns?: boolean; lookupImpl?: PublicAddressLookup } = {},
): Promise<ValidatedPublicHttpTarget> {
  let url: URL
  try { url = new URL(value) } catch { throw new Error('Invalid public HTTP URL') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Only credential-free HTTP(S) URLs are allowed')
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') ||
      host.endsWith('.internal') || host === 'metadata.google.internal') throw new Error('Private URL host is blocked')
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new Error('Private URL address is blocked')
    return { url, addresses: [{ address: host, family: isIP(host) as 4 | 6 }] }
  }
  if (options.resolveDns === false) return { url, addresses: [] }
  const addresses = await (options.lookupImpl ?? systemLookup)(host)
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error('URL resolves to a private address')
  }
  return { url, addresses: addresses.map(({ address, family }) => ({ address, family })) }
}

export async function assertPublicHttpUrl(value: string, options: { resolveDns?: boolean } = {}): Promise<URL> {
  return (await resolvePublicHttpTarget(value, options)).url
}
