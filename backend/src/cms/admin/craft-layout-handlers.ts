import { z } from 'zod'
import type { Context } from 'hono'
import { ApiError } from '../../lib/errors.js'
import { FieldLayoutInputSchema } from './craft-schemas.js'
import { getCraftSite } from './craft-route-context.js'

export function craftLayoutHandlers(deps: any) {
  return {
    layoutGet: async (c: Context) => {
      const site = await getCraftSite(deps, c), uid = c.req.param('uid') ?? ''
      const entity = await deps.cms.schemaService.entities.findByUid(site.id, uid)
      if (!entity) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Not found')
      return c.json({ fields: entity.fields.map((field: any) => ({ name: field.name,
        tabName: field.tabName, widthPct: field.widthPct, conditionJson: field.conditionJson,
        helpText: field.helpText, reusableFieldId: field.reusableFieldId })) })
    },
    layoutPut: async (c: Context) => {
      const site = await getCraftSite(deps, c), uid = c.req.param('uid') ?? ''
      const entity = await deps.cms.schemaService.entities.findByUid(site.id, uid)
      if (!entity) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Not found')
      const input = FieldLayoutInputSchema.parse(await c.req.json()), fields = []
      for (const field of input.fields) {
        if (!entity.fields.some((item: any) => item.name === field.name)) {
          throw new ApiError(400, 'FIELD_NOT_FOUND', `Unknown field ${field.name}`)
        }
        fields.push(await deps.cms.schemaService.updateField(site.id, uid, field.name, field))
      }
      return c.json({ fields })
    },
    reusableGet: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      return c.json({ items: await deps.craft.listReusable(site.id) })
    },
    reusablePost: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      const input = z.object({ name: z.string().min(1), label: z.string().min(1),
        fieldType: z.string().min(1), config: z.record(z.string(), z.unknown()).default({}) })
        .parse(await c.req.json())
      return c.json(await deps.craft.createReusable({ ...input, siteId: site.id }), 201)
    },
    reusableDelete: async (c: Context) => {
      const site = await getCraftSite(deps, c)
      if (!await deps.craft.deleteReusable(site.id, c.req.param('fieldId') ?? '')) {
        throw new ApiError(404, 'REUSABLE_FIELD_NOT_FOUND', 'Not found')
      }
      return c.json({ deleted: true })
    },
  }
}
