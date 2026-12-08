import { ApiError } from '../../lib/errors.js'
import type { DocumentStore } from '../documents/document-store.types.js'
import type { PageInput, PageStore } from '../pages/page-repo.js'
import type { ReleaseStore } from './release-store.js'

export interface ReleasePageSnapshot { id: string | null; input: PageInput; expectedVersion?: number }
export interface AtomicReleaseDeps {
  releases: ReleaseStore; documents?: DocumentStore; docStore?: DocumentStore; pages?: PageStore
  pageSnapshots?: { list(releaseId: string): Promise<ReleasePageSnapshot[]> }
  tx?: <T>(fn: () => Promise<T>) => Promise<T>
}
export async function publishReleaseBundle(deps: AtomicReleaseDeps, releaseId: string, _context?: unknown) {
  const release = await deps.releases.get(releaseId)
  if (!release) throw new ApiError(404, 'RELEASE_NOT_FOUND', 'Release not found')
  if (release.status !== 'draft' && release.status !== 'scheduled') throw new ApiError(409, 'RELEASE_NOT_PUBLISHABLE', 'Release is not publishable')
  const [items, pageSnapshots] = await Promise.all([deps.releases.listItems(releaseId), deps.pageSnapshots?.list(releaseId) ?? []])
  if (!items.length && !pageSnapshots.length) throw new ApiError(400, 'RELEASE_EMPTY', 'Release has no content')
  if (new Set(items.map((item) => item.docRowId)).size !== items.length) throw new ApiError(409, 'RELEASE_DUPLICATE_ENTRY', 'Release contains duplicate entries')
  const documentStore = deps.documents ?? deps.docStore
  if (items.length && !documentStore) throw new ApiError(500, 'RELEASE_STORE_MISSING', 'Document store is required')
  if (pageSnapshots.length && (!deps.pages || !deps.pageSnapshots)) throw new ApiError(500, 'RELEASE_PAGE_STORE_MISSING', 'Page stores are required')
  const docs = await documentStore?.docsByIds(items.map((item) => item.docRowId)) ?? []
  if (docs.length !== items.length || docs.some((doc) => doc.siteId !== release.siteId || doc.deletedAt)) throw new ApiError(409, 'RELEASE_ENTRY_CONFLICT', 'Release entry is missing or out of scope')
  const currentPages = deps.pages ? await deps.pages.listBySite(release.siteId) : []
  for (const snapshot of pageSnapshots) {
    const current = currentPages.find((page) => page.id === snapshot.id)
    if (snapshot.id && !current) throw new ApiError(409, 'RELEASE_PAGE_CONFLICT', 'Release page no longer exists')
    if (current && snapshot.expectedVersion !== undefined && current.version !== snapshot.expectedVersion) throw new ApiError(409, 'RELEASE_PAGE_CONFLICT', 'Page changed after release was prepared')
    if (!snapshot.id && currentPages.some((page) => page.path === snapshot.input.path && page.locale === (snapshot.input.locale ?? 'fr'))) throw new ApiError(409, 'RELEASE_PAGE_CONFLICT', 'Release page path is already in use')
  }
  const run = deps.tx ?? (async <T>(fn: () => Promise<T>) => fn())
  await run(async () => {
    for (const item of items) {
      const current = docs.find((doc) => doc.id === item.docRowId)!
      const snapshot = item.snapshot as { data?: Record<string, unknown>; slug?: string | null; expectedVersion?: number }
      if (snapshot.expectedVersion !== undefined && current.version !== snapshot.expectedVersion) throw new ApiError(409, 'RELEASE_ENTRY_CONFLICT', 'Entry changed after release was prepared')
      await deps.releases.setItemPrevious(item.id, { data: current.data, slug: current.slug, status: current.status })
      await documentStore!.updateDocument(current.id, { data: snapshot.data ?? current.data, slug: snapshot.slug ?? current.slug, status: 'published', publishedAt: new Date(), version: current.version + 1 })
    }
    for (const page of pageSnapshots) await deps.pages!.upsert(release.siteId, page.id, { ...page.input, status: 'published' })
    await deps.releases.setStatus(releaseId, 'published', { publishedAt: new Date().toISOString(), scheduledAt: null })
  })
  return { release: await deps.releases.get(releaseId), publishedEntries: items.map((item) => item.docRowId), publishedPages: pageSnapshots.length }
}

export function createReleasePublisher(deps: AtomicReleaseDeps) {
  return (releaseId: string) => publishReleaseBundle(deps, releaseId)
}
