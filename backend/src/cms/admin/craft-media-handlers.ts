import { z } from 'zod'
import type { Context } from 'hono'
import { ApiError } from '../../lib/errors.js'
import { replaceMediaAsset } from '../media/media-dam-service.js'
import { deleteMediaVariants } from '../media/variant-cache.js'
import { getCraftSite } from './craft-route-context.js'

export function craftMediaHandlers(deps: any) {
  return {
    mediaPatch: async (c: Context) => {
      const site = await getCraftSite(deps, c), id = c.req.param('id') ?? ''
      const input = z.object({ focalX: z.number().min(0).max(1).optional(),
        focalY: z.number().min(0).max(1).optional(), cropRect: z.object({ x: z.number(), y: z.number(),
          width: z.number().positive(), height: z.number().positive() }).nullable().optional(),
        rotateDeg: z.number().int().min(-360).max(360).optional() }).parse(await c.req.json())
      const media = await deps.cms.media.findById(id)
      if (!media || media.siteId !== site.id) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Not found')
      if (input.focalX !== undefined || input.focalY !== undefined) {
        const updated = await deps.cms.media.updateFocal(id, input.focalX ?? media.focalX, input.focalY ?? media.focalY)
        await deleteMediaVariants(updated.storageKey)
      }
      if (input.cropRect !== undefined || input.rotateDeg !== undefined) {
        await deps.cms.media.updateProcessed(id, { width: media.width, height: media.height,
          variants: { ...media.variants, editor: { cropRect: input.cropRect ?? null, rotateDeg: input.rotateDeg ?? 0 } } })
      }
      return c.json(await deps.cms.media.findById(id))
    },
    mediaReplace: async (c: Context) => {
      const site = await getCraftSite(deps, c), id = c.req.param('id') ?? ''
      const listed = await deps.mediaDam.list(site.id, { limit: 500 })
      const media = listed.items.find((item: any) => item.id === id)
      if (!media) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Not found')
      const body = await c.req.parseBody(), file = body.file
      if (!(file instanceof File)) throw new ApiError(400, 'FILE_REQUIRED', 'File required')
      return c.json(await replaceMediaAsset(deps.mediaDam, deps.storage, media, {
        buffer: Buffer.from(await file.arrayBuffer()), filename: file.name,
        mimeType: file.type || 'application/octet-stream',
      }))
    },
  }
}
