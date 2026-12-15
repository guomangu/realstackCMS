import { isIP } from 'node:net'

export function isPublicDnsName(host) {
  if (!host || host.length > 253 || host !== host.toLowerCase() || isIP(host)) return false
  const labels = host.split('.')
  const reserved = ['localhost', 'local', 'internal', 'test', 'example', 'invalid', 'example.com', 'example.org', 'example.net']
  if (labels.length < 2 || !/^[a-z]{2,63}$/.test(labels.at(-1)) || reserved.some((suffix) => host === suffix || host.endsWith('.' + suffix))) return false
  if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return false
  try { return new URL('https://' + host).hostname === host } catch { return false }
}

export function publicHttpsOrigin(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.origin === value && url.port !== '0' && isPublicDnsName(url.hostname) ? url.origin : null
  } catch { return null }
}

export function validatePublicOrigins(env, add) {
  const read = (name) => (env[name] ?? '').trim()
  const host = env.CMS_ADMIN_HOST ?? ''
  const expected = 'https://' + host
  if (!isPublicDnsName(host)) add('CMS_ADMIN_HOST', 'must be a canonical public DNS name without scheme, port or wildcard')
  for (const name of ['API_BASE_URL', 'EXPO_PUBLIC_API_URL']) {
    if (publicHttpsOrigin(env[name] ?? '') !== expected) add(name, 'must be the HTTPS origin of CMS_ADMIN_HOST')
  }
  const origins = read('CORS_ORIGINS').split(',').map((origin) => origin.trim()).filter(Boolean).map(publicHttpsOrigin)
  if (!origins.length || origins.some((origin) => !origin)) add('CORS_ORIGINS', 'must contain public HTTPS origins without credentials, paths, queries or fragments')
  if (!origins.includes(expected)) add('CORS_ORIGINS', 'must include the CMS_ADMIN_HOST origin')
  if (env.CMS_INTERNAL_SECRET) add('CMS_INTERNAL_SECRET', 'must be empty in production')
}
