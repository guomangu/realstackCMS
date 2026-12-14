import { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../lib/errors.js'
import { allowAllAuthorizer } from '../cms/auth/authorizer.js'
import { publishRelease, rollbackRelease } from '../cms/releases/release-service.js'
import { assertReleaseItemsForSite, ItemInputSchema, ReleaseInputSchema, publishReleaseBundle, releaseItemOr404, releaseOr404, siteOr404, snapshotOfSiteDoc, type ReleasesDeps } from './cms-releases-helpers.js'

/** Releases de contenu (D11) : CRUD, ajout de documents (snapshot), publish/rollback atomiques, planification. */
export function createReleasesRouter(deps: ReleasesDeps): Hono {
  const router = new Hono()
  const auth = deps.authorizer ?? allowAllAuthorizer
  const serviceDeps = { releases: deps.releases, docStore: deps.docStore, tagCache: deps.tagCache, events: deps.events, tx: deps.tx }

  router.get('/api/v1/admin/sites/:siteSlug/releases', async (c) => {
    await auth.authorize(c, 'content:read')
    return c.json({ items: await deps.releases.listBySite((await siteOr404(deps, c)).id) })
  })

  router.post('/api/v1/admin/sites/:siteSlug/releases', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c)
    const input = ReleaseInputSchema.parse(await c.req.json().catch(() => ({})))
    return c.json(await deps.releases.create(site.id, { ...input, createdBy: 'studio' }), 201)
  })

  router.get('/api/v1/admin/sites/:siteSlug/releases/:id', async (c) => {
    await auth.authorize(c, 'content:read')
    const site = await siteOr404(deps, c)
    const release = await releaseOr404(deps.releases, site.id, c.req.param('id') as string)
    await assertReleaseItemsForSite(deps, site.id, release.id)
    return c.json({ release, items: await deps.releases.listItems(release.id) })
  })

  router.post('/api/v1/admin/sites/:siteSlug/releases/:id/items', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c)
    const release = await releaseOr404(deps.releases, site.id, c.req.param('id') as string)
    const input = ItemInputSchema.parse(await c.req.json().catch(() => ({})))
    if ('pageId' in input) {
      if (!deps.pageReleases) throw new ApiError(501, 'PAGE_RELEASES_UNAVAILABLE', 'Pages en release indisponibles.')
      const snapshot = await deps.pageReleases.snapshot(site.id, input.pageId)
      return c.json(await deps.pageReleases.addItem(release.id, { pageId: input.pageId, snapshot }), 201)
    }
    const snapshot = await snapshotOfSiteDoc(deps.docStore, site.id, input.docRowId)
    return c.json(await deps.releases.addItem(release.id, { docRowId: input.docRowId, entityUid: input.entityUid, snapshot }), 201)
  })

  router.delete('/api/v1/admin/sites/:siteSlug/releases/:id/items/:itemId', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c), releaseId = c.req.param('id') as string
    const release = await releaseOr404(deps.releases, site.id, releaseId)
    const itemId = c.req.param('itemId') as string
    await releaseItemOr404(deps.releases, release.id, itemId)
    await deps.releases.removeItem(itemId)
    return c.json({ deleted: true })
  })

  router.post('/api/v1/admin/sites/:siteSlug/releases/:id/publish', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c), release = await releaseOr404(deps.releases, site.id, c.req.param('id') as string)
    await assertReleaseItemsForSite(deps, site.id, release.id)
    const publishDocs = () => publishRelease(deps.pageReleases ? { ...serviceDeps, tx: undefined } : serviceDeps, release.id)
    return c.json(await publishReleaseBundle(deps, release.id, publishDocs))
  })

  router.post('/api/v1/admin/sites/:siteSlug/releases/:id/rollback', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c)
    const release = await releaseOr404(deps.releases, site.id, c.req.param('id') as string)
    await assertReleaseItemsForSite(deps, site.id, release.id)
    return c.json({ release: await rollbackRelease(serviceDeps, release.id) })
  })

  router.post('/api/v1/admin/sites/:siteSlug/releases/:id/schedule', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c)
    const release = await releaseOr404(deps.releases, site.id, c.req.param('id') as string)
    await assertReleaseItemsForSite(deps, site.id, release.id)
    const body = z.object({ scheduledAt: z.string() }).parse(await c.req.json().catch(() => ({})))
    const at = new Date(body.scheduledAt)
    await deps.releases.setStatus(release.id, 'scheduled', { scheduledAt: at.toISOString() })
    await deps.enqueue?.('cms-scheduled-publish', 'release.publish', { releaseId: release.id, siteId: release.siteId }, { jobId: `release-${release.id}`, delay: Math.max(at.getTime() - Date.now(), 0) })
    return c.json({ scheduled: true, scheduledAt: at.toISOString() })
  })

  router.delete('/api/v1/admin/sites/:siteSlug/releases/:id', async (c) => {
    await auth.authorize(c, 'content:write')
    const site = await siteOr404(deps, c)
    const release = await releaseOr404(deps.releases, site.id, c.req.param('id') as string)
    await deps.releases.delete(release.id)
    return c.json({ deleted: true })
  })

  return router
}
