import { z } from 'zod'
import type { Context } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { ReleaseStore } from '../cms/releases/release-store.js'
import type { DocumentStore } from '../cms/documents/document-store.types.js'
import type { TagCache } from '../cms/cache/tag-cache.js'
import type { EventBus } from '../cms/events/event-bus.js'
import type { Authorizer } from '../cms/auth/authorizer.js'
import { activeReleaseDocuments } from '../cms/releases/release-validation.js'

export const ReleaseInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).nullable().optional(),
})

export const ItemInputSchema = z.object({
  docRowId: z.string().uuid(),
  entityUid: z.string().min(1).max(80),
}).or(z.object({ pageId: z.string().min(1).max(120) }))

export interface ReleasesDeps {
  sites: SiteStore
  releases: ReleaseStore
  docStore: DocumentStore
  tagCache?: TagCache
  events?: EventBus
  enqueue?: (queue: string, name: string, payload: unknown, opts?: { jobId?: string; delay?: number }) => Promise<unknown>
  tx?: <T>(fn: () => Promise<T>) => Promise<T>
  pageReleases?: {
    snapshot(siteId: string, pageId: string): Promise<unknown>
    addItem(releaseId: string, item: { pageId: string; snapshot: unknown }): Promise<unknown>
    publish(releaseId: string, publishDocuments: () => Promise<unknown>): Promise<unknown>
  }
  authorizer?: Authorizer
}

export function publishReleaseBundle(deps: ReleasesDeps, releaseId: string, publishDocuments: () => Promise<unknown>) {
  return deps.pageReleases ? deps.pageReleases.publish(releaseId, publishDocuments) : publishDocuments()
}

export async function siteOr404(deps: ReleasesDeps, c: Context) {
  const site = await deps.sites.findBySlug(c.req.param('siteSlug') as string)
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  return site
}

export async function releaseOr404(releases: ReleasesDeps['releases'], siteId: string, releaseId: string) {
  const release = await releases.get(releaseId)
  if (!release || release.siteId !== siteId) throw new ApiError(404, 'RELEASE_NOT_FOUND', 'Release introuvable.')
  return release
}

export async function releaseItemOr404(releases: ReleasesDeps['releases'], releaseId: string, itemId: string) {
  if (!(await releases.listItems(releaseId)).some((item) => item.id === itemId)) {
    throw new ApiError(404, 'RELEASE_NOT_FOUND', 'Release introuvable.')
  }
}

export async function assertReleaseItemsForSite(deps: ReleasesDeps, siteId: string, releaseId: string) {
  const items = await deps.releases.listItems(releaseId)
  await activeReleaseDocuments(deps.docStore, siteId, items)
  const pageItems = items.filter((item) => item.entityUid === '__page__')
  if (pageItems.length && !deps.pageReleases) throw new ApiError(409, 'RELEASE_PAGE_CONFLICT', 'Release page is out of scope.')
  for (const item of pageItems) {
    const snapshot = item.snapshot as { id?: string; siteId?: string }
    if (snapshot.id !== item.docRowId || snapshot.siteId !== siteId) throw new ApiError(409, 'RELEASE_PAGE_CONFLICT', 'Release page is out of scope.')
    await deps.pageReleases!.snapshot(siteId, item.docRowId)
  }
}

export async function snapshotOfSiteDoc(docStore: DocumentStore, siteId: string, docRowId: string) {
  const [row] = await docStore.docsByIds([docRowId])
  if (!row || row.siteId !== siteId || row.deletedAt) throw new ApiError(404, 'DOC_NOT_FOUND', 'Document introuvable.')
  return { data: row.data, slug: row.slug, status: row.status }
}
