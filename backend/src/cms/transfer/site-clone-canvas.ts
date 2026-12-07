import type { TransferDeps } from './transfer-service.js'

export async function copyCloneCanvas(deps: TransferDeps, sourceId: string, targetId: string) {
  const counts = { pages: 0, regions: 0, patterns: 0, cards: 0, views: 0 }
  if (deps.cards) for (const card of await deps.cards.listBySite(sourceId)) {
    const { id: _id, siteId: _siteId, ...input } = card
    await deps.cards.upsert(targetId, input)
    counts.cards++
  }
  if (deps.views) for (const view of await deps.views.listBySite(sourceId)) {
    const { id: _id, siteId: _siteId, ...input } = view
    await deps.views.upsert(targetId, input)
    counts.views++
  }
  if (deps.pages) for (const page of await deps.pages.listBySite(sourceId)) {
    const { id: _id, siteId: _siteId, version: _version, ...input } = page
    await deps.pages.upsert(targetId, null, input)
    counts.pages++
  }
  if (deps.canvas) {
    for (const region of await deps.canvas.listRegions(sourceId)) {
      const { id: _id, siteId: _siteId, ...input } = region
      await deps.canvas.saveRegion(targetId, null, input)
      counts.regions++
    }
    for (const pattern of await deps.canvas.listPatterns(sourceId)) {
      const { id: _id, siteId: _siteId, ...input } = pattern
      await deps.canvas.savePattern(targetId, input)
      counts.patterns++
    }
  }
  return counts
}
