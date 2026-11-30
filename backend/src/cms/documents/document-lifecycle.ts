import { ApiError } from '../../lib/errors.js'
import { buildSearchText, extractGeo } from './search-indexer.js'
import { syncRelations } from './relation-sync.js'
import type { MutationCtx } from './document-mutation-helpers.js'
import type { ActorContext, DocumentEnvelope, DocumentRevision } from './document.types.js'

/** Publication (imm\u00e9diate ou programm\u00e9e via job BullMQ) d'un document. */
export async function publishDocument(
  ctx: MutationCtx,
  id: string,
  opts: { scheduledAt?: string },
  actor: ActorContext
): Promise<DocumentEnvelope> {
  const { deps, invalidate, mustRow, writeRevision, envelopeFor } = ctx
  const row = await mustRow(id)
  const scheduledAt = opts.scheduledAt ? new Date(opts.scheduledAt) : null
  const now = new Date()
  const isScheduled = scheduledAt !== null && scheduledAt > now
  const patch = isScheduled
    ? { status: 'scheduled', scheduledAt }
    : { status: 'published', publishedAt: now, scheduledAt: null, version: row.version + 1 }
  const updated = (await deps.store.updateDocument(row.id, patch)) ?? row
  if (isScheduled && scheduledAt && deps.enqueueScheduledPublish) {
    await deps.enqueueScheduledPublish(row.id, scheduledAt)
  }
  await writeRevision({ ...updated, version: patch.version ?? updated.version }, 'publish', actor)
  await invalidate()
  return envelopeFor(updated)
}

/** Liste des r\u00e9visions immuables (plafond 200). */
export async function listRevisions(ctx: MutationCtx, id: string, limit = 50): Promise<DocumentRevision[]> {
  const row = await ctx.mustRow(id)
  const revisions = await ctx.deps.store.listRevisions(row.id, Math.min(limit, 200))
  return revisions.map((r) => ({
    id: r.id,
    docRowId: r.docRowId,
    version: r.version,
    status: r.status,
    data: r.data,
    relationsSnapshot: r.relationsSnapshot,
    actorType: r.actorType,
    actorId: r.actorId,
    changeSummary: r.changeSummary,
    createdAt: new Date(r.createdAt).toISOString(),
  }))
}

/** Rollback vers une r\u00e9vision ant\u00e9rieure (cr\u00e9e une nouvelle version). */
export async function rollbackRevision(
  ctx: MutationCtx,
  id: string,
  version: number,
  actor: ActorContext
): Promise<DocumentEnvelope> {
  const { deps, siteId, entityUid, common, invalidate, mustRow, writeRevision, envelopeFor } = ctx
  const { store } = deps
  const { entity } = await common(siteId, entityUid)
  const row = await mustRow(id)
  const rev = await store.findRevision(row.id, version)
  if (!rev) throw new ApiError(404, 'REVISION_NOT_FOUND', `R\u00e9vision v${version} introuvable.`)
  const geo = extractGeo(entity, rev.data)
  const updated = await store.updateDocument(row.id, {
    data: rev.data,
    status: rev.status,
    searchText: buildSearchText(entity, rev.data),
    latitude: geo.latitude,
    longitude: geo.longitude,
    version: row.version + 1,
  })
  const finalRow = updated ?? row
  const snap = rev.relationsSnapshot as Record<string, string[]>
  const resolved = []
  for (const [fieldName, ids] of Object.entries(snap)) {
    const field = entity.fields.find((f) => f.name === fieldName)
    if (field) resolved.push({ field, targets: await store.docsByIds(ids) })
  }
  await syncRelations(store, siteId, finalRow, resolved)
  await writeRevision(finalRow, `rollback to v${version}`, actor)
  await invalidate()
  return envelopeFor(finalRow)
}
