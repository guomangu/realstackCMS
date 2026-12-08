import { Hono } from 'hono'
import { z } from 'zod'
import type { CmsDocumentsDeps } from './cms-documents.js'
import type { MediaDamStore } from '../cms/media/media-dam-store.js'
import type { MediaStore } from '../cms/media/media-repo.js'
import type { StorageDriver } from '../cms/media/storage-driver.js'
import { replaceMediaAsset } from '../cms/media/media-dam-service.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

const Inline = z.union([z.object({ data: z.record(z.string(), z.unknown()) }).strict(), z.object({ field: z.string().min(1).max(100), value: z.unknown() }).strict()])
const Reorder = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) }).strict()
const Meta = z.object({ filename: z.string().min(1).max(255).optional(), altText: z.string().max(1000).optional(), caption: z.string().max(1000).optional(), focalX: z.number().min(0).max(1).optional(), focalY: z.number().min(0).max(1).optional() }).strict()
export function createCmsCraftProOpsRouter(d: CmsDocumentsDeps & { mediaDam: { sites: CmsDocumentsDeps['sites']; media: MediaStore; dam: MediaDamStore; storage: StorageDriver }; authorizer?: Authorizer }): Hono {
  const r = new Hono(), auth = d.authorizer ?? allowAllAuthorizer
  const site = async (slug: string) => { const s = await d.sites.findBySlug(slug); if (!s) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return s }
  r.patch('/api/v1/cms/:siteSlug/:entityUid/documents/:id/inline', async c => { const actor = await auth.authorize(c, 'documents:write'), s = await site(c.req.param('siteSlug')), p = Inline.parse(await c.req.json()), data = 'data' in p ? p.data : { [p.field]: p.value }; return c.json(await d.service.documents(s.id, c.req.param('entityUid')).update(c.req.param('id'), { data }, actor)) })
  r.post('/api/v1/cms/:siteSlug/:entityUid/reorder', async c => { const actor = await auth.authorize(c, 'documents:write'), s = await site(c.req.param('siteSlug')), { ids } = Reorder.parse(await c.req.json()), docs = d.service.documents(s.id, c.req.param('entityUid')); const items = await Promise.all([...new Set(ids)].map((id, index) => docs.update(id, { data: { sortOrder: index } }, actor))); return c.json({ items, total: items.length }) })
  r.post('/api/v1/cms/:siteSlug/media/:mediaId/edit-meta', async c => { await auth.authorize(c, 'media:write'); const sid = await site(c.req.param('siteSlug')), result = await d.mediaDam.dam.patch(sid.id, c.req.param('mediaId'), Meta.parse(await c.req.json())); if (!result) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.'); return c.json(result) })
  r.put('/api/v1/cms/:siteSlug/media/:mediaId/replace', async c => { await auth.authorize(c, 'media:write'); const s = await site(c.req.param('siteSlug')), listed = await d.mediaDam.dam.list(s.id, { limit: 500 }), media = listed.items.find(item => item.id === c.req.param('mediaId')); if (!media) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Média introuvable.'); const body = await c.req.parseBody(), file = body.file; if (!(file instanceof File)) throw new ApiError(400, 'FILE_REQUIRED', 'Champ file requis.'); return c.json(await replaceMediaAsset(d.mediaDam.dam, d.mediaDam.storage, media, { buffer: Buffer.from(await file.arrayBuffer()), filename: file.name, mimeType: file.type || 'application/octet-stream', altText: String(body.alt ?? ''), caption: String(body.caption ?? '') })) })
  return r
}
