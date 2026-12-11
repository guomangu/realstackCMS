import { z } from 'zod'
import { AdapterError } from '../core/base-adapter.js'

const idPattern = /^(node|way|relation)\/([1-9]\d{0,15})$/
export type OsmType = 'node' | 'way' | 'relation'
export interface OsmExternalId { type: OsmType; id: string }

export function parseOsmExternalId(raw: string): OsmExternalId {
  const match = idPattern.exec(raw)
  if (!match || BigInt(match[2]!) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new AdapterError('Identifiant OSM invalide', 'INVALID_EXTERNAL_ID')
  }
  return { type: match[1] as OsmType, id: match[2]! }
}

const coordinate = z.number().finite()
  .refine((value) => value >= -90 && value <= 90, 'latitude hors limites')
const longitude = z.number().finite()
  .refine((value) => value >= -180 && value <= 180, 'longitude hors limites')
const elementSchema = z.object({
  type: z.enum(['node', 'way', 'relation']), id: z.number().int().positive(),
  lat: coordinate.optional(), lon: longitude.optional(),
  center: z.object({ lat: coordinate, lon: longitude }).optional(),
  tags: z.record(z.string(), z.string()).default({}),
})

export function parseOverpassElement(raw: unknown, requested: OsmExternalId) {
  const parsed = z.object({ elements: z.array(elementSchema) }).safeParse(raw)
  if (!parsed.success) throw new AdapterError('Réponse Overpass invalide', 'INVALID_RESPONSE')
  const element = parsed.data.elements.find((item) => item.type === requested.type && item.id === Number(requested.id))
  if (!element) throw new AdapterError('Objet OSM introuvable', 'NOT_FOUND')
  const latitude = element.type === 'node' ? element.lat : element.center?.lat
  const longitudeValue = element.type === 'node' ? element.lon : element.center?.lon
  const title = element.tags.name?.trim()
  if (!title || latitude === undefined || longitudeValue === undefined) {
    throw new AdapterError('Objet OSM sans nom ou coordonnées', 'INVALID_RESPONSE')
  }
  return { element, title, latitude, longitude: longitudeValue, description: element.tags.description?.trim() || null }
}
