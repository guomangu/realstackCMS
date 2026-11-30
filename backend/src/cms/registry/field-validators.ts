import { z } from 'zod'
import type { FieldDef } from './registry.types.js'

const rules = (field: FieldDef): Record<string, unknown> => field.validationRules ?? {}
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

function scalarValidator(field: FieldDef): z.ZodType {
  const r = rules(field)
  switch (field.fieldType) {
    case 'string':
    case 'text':
    case 'richtext': {
      let s = z.string()
      if (num(r.minLength) !== undefined) s = s.min(num(r.minLength)!)
      if (num(r.maxLength) !== undefined) s = s.max(num(r.maxLength)!)
      if (typeof r.pattern === 'string') s = s.regex(new RegExp(r.pattern))
      return s
    }
    case 'number': {
      let n = z.number()
      if (num(r.min) !== undefined) n = n.min(num(r.min)!)
      if (num(r.max) !== undefined) n = n.max(num(r.max)!)
      return n
    }
    case 'integer': {
      let n = z.number().int()
      if (num(r.min) !== undefined) n = n.min(num(r.min)!)
      if (num(r.max) !== undefined) n = n.max(num(r.max)!)
      return n
    }
    case 'boolean':
      return z.boolean()
    case 'date':
      return z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format date attendu : YYYY-MM-DD.')
    case 'datetime':
      return z.iso.datetime({ message: 'Date ISO 8601 attendue.' })
    case 'email':
      return z.email('Adresse e-mail invalide.')
    case 'url':
      return z.string().regex(/^https?:\/\/.+/, 'URL http(s) attendue.')
    case 'slug':
      return z.string().regex(/^[a-z0-9-]+$/, 'Slug : minuscules, chiffres et tirets uniquement.')
    case 'enum': {
      const options = Array.isArray(r.options) ? r.options : []
      const values = options.map((o) => String((o as { value: unknown }).value))
      const base = values.length > 0 ? z.enum(values as [string, ...string[]]) : z.string()
      return r.multiple === true ? z.array(base) : base
    }
    case 'media': {
      const base = z.uuid('Identifiant m\u00e9dia (uuid) attendu.')
      return r.multiple === true ? z.array(base) : base
    }
    case 'geo_point':
      return z.object({
        lat: z.number().min(-90).max(90, 'Latitude WGS 84 hors bornes [-90, 90].'),
        lng: z.number().min(-180).max(180, 'Longitude WGS 84 hors bornes [-180, 180].'),
        label: z.string().max(256).optional(),
      })
    case 'json':
      return z.unknown()
    default:
      return z.unknown()
  }
}

/** Construit le validateur Zod v4 d'un champ (relation/computed exclus : g\u00e9r\u00e9s autrement). */
export function buildFieldValidator(field: FieldDef): z.ZodType {
  if (field.fieldType === 'relation' || field.fieldType === 'computed') return z.unknown()
  const base = scalarValidator(field)
  return field.required ? base : base.optional()
}
