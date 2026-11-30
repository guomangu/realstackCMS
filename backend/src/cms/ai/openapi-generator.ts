import { FIELD_TYPES } from '../registry/registry.types.js'
import type { EntityTypeDef } from '../registry/registry.types.js'

const JSON_TYPE: Record<string, Record<string, unknown>> = {
  string: { type: 'string' },
  text: { type: 'string' },
  richtext: { type: 'string' },
  number: { type: 'number' },
  integer: { type: 'integer' },
  boolean: { type: 'boolean' },
  date: { type: 'string', format: 'date' },
  datetime: { type: 'string', format: 'date-time' },
  email: { type: 'string', format: 'email' },
  url: { type: 'string', format: 'uri' },
  slug: { type: 'string' },
  enum: { type: 'string' },
  media: { type: 'string', format: 'uuid' },
  geo_point: { type: 'object', properties: { lat: { type: 'number' }, lng: { type: 'number' }, label: { type: 'string' } } },
  relation: { type: 'string', description: 'document id ou slug, r\u00e9solu via cms_document_relations' },
  json: {},
  computed: {},
}

/** Sp\u00e9cification OpenAPI 3.1 dynamique (routes syst\u00e8me + sch\u00e9mas JSON des entit\u00e9s). */
export function generateOpenApi(siteSlug: string | undefined, entityTypes: EntityTypeDef[] = []) {
  const schemas: Record<string, unknown> = {}
  for (const entity of entityTypes) {
    const properties: Record<string, unknown> = {}
    for (const field of entity.fields) {
      if (!FIELD_TYPES.includes(field.fieldType)) continue
      properties[field.name] = { ...(JSON_TYPE[field.fieldType] ?? {}), description: field.label, ...(field.required ? {} : {}) }
    }
    schemas[`Data_${entity.uid}`] = { type: 'object', properties, required: entity.fields.filter((f) => f.required && f.fieldType !== 'relation' && f.fieldType !== 'computed').map((f) => f.name) }
  }
  return {
    openapi: '3.1.0',
    info: { title: siteSlug ? `RealStack CMS — ${siteSlug}` : 'RealStack CMS', version: '1.0.0' },
    paths: {
      '/api/v1/ai/capabilities': { get: { summary: 'Manifeste des capacit\u00e9s', responses: { '200': { description: 'OK' } } } },
      '/api/v1/ai/blueprint': { post: { summary: 'Applique un blueprint (dryRun/apply)', responses: { '200': { description: 'OK' }, '400': { description: 'Blueprint invalide' } } } },
      '/api/v1/cms/{siteSlug}/{entityUid}': { get: { summary: 'findMany Strapi-like', responses: { '200': { description: 'Page de documents' } } } },
      '/api/v1/cms/{siteSlug}/{entityUid}/query': { post: { summary: 'findMany via corps JSON', responses: { '200': { description: 'OK' } } } },
      '/api/v1/render/{siteSlug}/resolve': { get: { summary: 'R\u00e9sout un chemin public (ETag/304)', responses: { '200': { description: 'Page hydrat\u00e9e' } } } },
    },
    components: { schemas },
  }
}
