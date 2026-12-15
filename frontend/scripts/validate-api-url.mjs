const localSuffixes = [
  'localhost', 'local', 'internal', 'test', 'example', 'invalid',
  'example.com', 'example.net', 'example.org',
]

function isPublicHost(hostname) {
  const host = hostname.toLowerCase()
  const domain = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
  return domain.test(host) && !localSuffixes.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
}

function isPublicHttpsOrigin(value) {
  const raw = value?.trim() ?? ''
  if (!/^https:\/\/[^/?#\\\s]+\/?$/i.test(raw) || raw.includes('@')) return false
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && !url.username && !url.password && url.port !== '0' && isPublicHost(url.hostname)
  } catch {
    return false
  }
}

if (!isPublicHttpsOrigin(process.env.EXPO_PUBLIC_API_URL)) {
  console.error('EXPO_PUBLIC_API_URL must be a public HTTPS origin without credentials, path, query or fragment.')
  process.exitCode = 1
}
