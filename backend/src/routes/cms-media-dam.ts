import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { MediaStore } from '../cms/media/media-repo.js'
import type { MediaDamStore } from '../cms/media/media-dam-store.js'
import type { StorageDriver } from '../cms/media/storage-driver.js'
import { replaceMediaAsset } from '../cms/media/media-dam-service.js'
import { ApiError } from '../lib/errors.js'
import { deleteMediaVariants } from '../cms/media/variant-cache.js'

const Patch = z.object({ filename: z.string().min(1).max(255).optional(), altText: z.string().max(1000).optional(), caption: z.string().max(1000).optional(), folderId: z.string().uuid().nullable().optional(), focalX: z.number().min(0).max(1).optional(), focalY: z.number().min(0).max(1).optional() })
const Ids = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) })
export function createMediaDamRouter(deps: { sites: SiteStore; media: MediaStore; dam: MediaDamStore; storage: StorageDriver; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const siteId = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site.id }
  router.get('/api/v1/cms/:siteSlug/media', async (c) => { await auth.authorize(c, 'media:read'); const n=Number(c.req.query('limit')??100),offset=Number(c.req.query('offset')??0),result = await deps.dam.list(await siteId(c.req.param('siteSlug')), { q: c.req.query('q'), mimePrefix: c.req.query('mimePrefix'), folderId: c.req.query('folderId'), sort: c.req.query('sort'), limit: Math.max(1,Math.min(200,Math.trunc(Number.isFinite(n)?n:100))), offset: Math.max(0,Math.trunc(Number.isFinite(offset)?offset:0)) }); return c.json(result) })
  router.patch('/api/v1/cms/:siteSlug/media/:mediaId', async (c) => { await auth.authorize(c, 'media:write'); const row = await deps.dam.patch(await siteId(c.req.param('siteSlug')), c.req.param('mediaId'), Patch.parse(await c.req.json())); if (!row) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.'); return c.json(row) })
  router.post('/api/v1/cms/:siteSlug/media/:mediaId/replace', async (c) => {
    await auth.authorize(c, 'media:write'); const row = await deps.dam.list(await siteId(c.req.param('siteSlug')), { limit: 500 }); const media = row.items.find((item) => item.id === c.req.param('mediaId'))
    if (!media) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.')
    const body = await c.req.parseBody(), file = body.file
    if (!(file instanceof File)) throw new ApiError(400, 'FILE_REQUIRED', 'Champ file requis.')
    return c.json(await replaceMediaAsset(deps.dam, deps.storage, media, { buffer: Buffer.from(await file.arrayBuffer()), filename: file.name, mimeType: file.type || 'application/octet-stream', altText: String(body.alt ?? ''), caption: String(body.caption ?? '') }))
  })
  router.post('/api/v1/cms/:siteSlug/media/bulk-move', async (c) => { await auth.authorize(c, 'media:write'); const body = Ids.extend({ folderId: z.string().uuid().nullable() }).parse(await c.req.json()); return c.json({ moved: await deps.dam.move(await siteId(c.req.param('siteSlug')), body.ids, body.folderId) }) })
  router.post('/api/v1/cms/:siteSlug/media/bulk-delete', async (c) => {
    await auth.authorize(c, 'media:write')
    const { ids } = Ids.parse(await c.req.json())
    const records = await deps.dam.delete(await siteId(c.req.param('siteSlug')), ids)
    // Soft-delete rows first; per record, keep variants if removing its original fails.
    await Promise.all(records.map(async (record) => {
      await deps.storage.delete(record.storageKey)
      await deleteMediaVariants(record.storageKey)
    }))
    return c.json({ deleted: records.length })
  })
  return router
}
