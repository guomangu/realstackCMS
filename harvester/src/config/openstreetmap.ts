import { AdapterError } from '../core/base-adapter.js'

/** Aucun endpoint public n'est utilisé implicitement : l'opt-in doit fournir l'URL. */
export function requireOsmEndpoint(): URL {
  const raw = process.env.HARVESTER_OSM_ENDPOINT?.trim()
  if (!raw) throw new AdapterError('HARVESTER_OSM_ENDPOINT absent', 'MISSING_CONFIG')
  try {
    const url = new URL(raw)
    const path = url.pathname.replace(/\/+$/, '')
    if (!['http:', 'https:'].includes(url.protocol) || !path.endsWith('/api/interpreter')) {
      throw new Error('endpoint')
    }
    if (url.username || url.password || url.hash || url.searchParams.has('data')) throw new Error('endpoint')
    return url
  } catch {
    throw new AdapterError('HARVESTER_OSM_ENDPOINT invalide', 'INVALID_CONFIG')
  }
}
