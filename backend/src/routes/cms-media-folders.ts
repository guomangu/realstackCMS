import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { MediaFolderStore } from '../cms/media/media-folder-store.js'
import { ApiError } from '../lib/errors.js'

const Input = z.object({ name: z.string().trim().min(1).max(120), parentId: z.string().uuid().nullable().optional(), path: z.string().optional() })
export function createMediaFoldersRouter(deps: { sites: SiteStore; folders: MediaFolderStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const siteId = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site.id }
  const base = '/api/v1/cms/:siteSlug/media-folders'
  router.get(base, async (c) => { await auth.authorize(c, 'media:read'); return c.json({ items: await deps.folders.list(await siteId(c.req.param('siteSlug'))) }) })
  router.post(base, async (c) => { await auth.authorize(c, 'media:write'); const body = Input.parse(await c.req.json()); return c.json(await deps.folders.create(await siteId(c.req.param('siteSlug')), body), 201) })
  router.patch(`${base}/:folderId`, async (c) => {
    await auth.authorize(c, 'media:write'); const row = await deps.folders.update(await siteId(c.req.param('siteSlug')), c.req.param('folderId'), Input.partial().parse(await c.req.json()))
    if (!row) throw new ApiError(404, 'MEDIA_FOLDER_NOT_FOUND', 'Dossier introuvable.')
    return c.json(row)
  })
  router.delete(`${base}/:folderId`, async (c) => { await auth.authorize(c, 'media:write'); if (!await deps.folders.delete(await siteId(c.req.param('siteSlug')), c.req.param('folderId'))) throw new ApiError(404, 'MEDIA_FOLDER_NOT_FOUND', 'Dossier introuvable.'); return c.json({ deleted: true }) })
  return router
}
