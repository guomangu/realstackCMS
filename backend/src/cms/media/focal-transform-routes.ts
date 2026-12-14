import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../admin/site-store.js'
import { ApiError } from '../../lib/errors.js'

export function createFocalTransformRouter(deps: { sites: SiteStore; media: any }) {
  const router = new Hono()
  const transform = async (c: any) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Not found')
    const media = await deps.media.findById(c.req.param('id'))
    if (!media || media.siteId !== site.id || media.variants.storyScoped === true) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Not found')
    const width = z.coerce.number().int().positive().max(4096).default(400).parse(c.req.query('w'))
    const height = z.coerce.number().int().positive().max(4096).default(300).parse(c.req.query('h'))
    const fit = z.enum(['crop', 'contain', 'cover', 'fill']).default('crop').parse(c.req.query('fit'))
    const rotation = Number((media.variants as any)?.editor?.rotateDeg ?? 0)
    const focal = `${media.focalX ?? 0.5},${media.focalY ?? 0.5}`
    const srcset = [1, 2, 3].map((scale) => `${media.url}?w=${width * scale}&h=${height * scale}&fit=${fit}&fp=${focal}&r=${rotation} ${scale}x`).join(', ')
    return c.json({ id: media.id, url: `${media.url}?w=${width}&h=${height}&fit=${fit}`, srcset, width, height, fit, focalPoint: { x: media.focalX ?? 0.5, y: media.focalY ?? 0.5 }, rotateDeg: rotation }, { headers: { 'X-Focal-Point': focal, 'X-Focal-Rotation': String(rotation) } })
  }
  router.get('/api/v1/render/:siteSlug/media/:id/transform', transform)
  return router
}
