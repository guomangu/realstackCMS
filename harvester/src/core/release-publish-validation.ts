import type { ReleaseDocRow, ReleasePublishDeps } from './release-publish.js'

export async function activeReleaseDocs(
  deps: Pick<ReleasePublishDeps, 'findDoc'>,
  siteId: string,
  items: { docRowId: string }[],
): Promise<Map<string, ReleaseDocRow>> {
  const docs = await Promise.all(items.map((item) => deps.findDoc(item.docRowId)))
  if (docs.some((doc) => !doc || doc.siteId !== siteId || doc.deletedAt)) throw new Error('RELEASE_ENTRY_INVALID')
  return new Map(docs.filter((doc): doc is ReleaseDocRow => !!doc).map((doc) => [doc.id, doc]))
}
