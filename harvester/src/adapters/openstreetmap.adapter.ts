import { sql } from 'drizzle-orm'
import { getDb } from '../db/client.js'
import { externalApiCache, locations } from '../db/schema.js'
import { AdapterError, type BaseAdapter } from '../core/base-adapter.js'
import { fetchJson } from '../core/http-client.js'
import { requireOsmEndpoint } from '../config/openstreetmap.js'
import { parseOsmExternalId, parseOverpassElement } from './openstreetmap.response.js'

export const SOURCE = 'openstreetmap'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const USER_AGENT = 'RealStackCMS-Harvester/1.0 (+https://github.com/guomangu/realstackCMS)'

export const openstreetmapAdapter: BaseAdapter = {
  name: SOURCE,
  rateLimit: { max: 1, durationMs: 60_000 },
  concurrency: 1,

  async execute({ externalId }) {
    const requested = parseOsmExternalId(externalId)
    const endpoint = requireOsmEndpoint()
    endpoint.searchParams.set('data', `[out:json][timeout:10];${requested.type}(${requested.id});out center tags;`)
    const payload = await fetchJson<unknown>(endpoint.toString(), {
      headers: { 'user-agent': USER_AGENT }, timeoutMs: 12_000, attempts: 1,
    })
    const record = parseOverpassElement(payload, requested)
    if (!Number.isFinite(record.latitude) || !Number.isFinite(record.longitude)) {
      throw new AdapterError('Coordonnées OSM invalides', 'INVALID_RESPONSE')
    }
    const now = new Date()
    const expiresAt = new Date(now.getTime() + CACHE_TTL_MS)
    await getDb().transaction(async (tx) => {
      await tx.insert(externalApiCache).values({
        source: SOURCE, cacheKey: `${SOURCE}:${externalId}`, payload, fetchedAt: now, expiresAt, status: 'success',
      }).onConflictDoUpdate({
        target: externalApiCache.cacheKey, set: { payload, fetchedAt: now, expiresAt, status: 'success' },
      })
      await tx.insert(locations).values({
        source: SOURCE, externalId, title: record.title, description: record.description,
        latitude: record.latitude, longitude: record.longitude,
        geom: sql`ST_SetSRID(ST_MakePoint(${record.longitude}, ${record.latitude}), 4326)`, updatedAt: now,
      }).onConflictDoUpdate({
        target: [locations.source, locations.externalId],
        set: { title: record.title, description: record.description, latitude: record.latitude,
          longitude: record.longitude, geom: sql`ST_SetSRID(ST_MakePoint(${record.longitude}, ${record.latitude}), 4326)`, updatedAt: now },
      })
    })
  },
}
