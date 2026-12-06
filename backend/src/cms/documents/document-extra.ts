import type { MutationCtx } from './document-mutation-helpers.js'
import type { ActorContext, DocumentEnvelope } from './document.types.js'
import { createDocument } from './document-create.js'
import { ApiError } from '../../lib/errors.js'
import { assertUniqueValues } from './document-unique.js'

export async function unpublishDocument(ctx: MutationCtx, id: string, actor: ActorContext): Promise<DocumentEnvelope> {
  const row = await ctx.mustRow(id)
  const updated = (await ctx.deps.store.updateDocument(row.id, {
    status: 'draft', publishedAt: null, scheduledAt: null, scheduledUnpublishAt: null, version: row.version + 1,
  })) ?? row
  await ctx.writeRevision(updated, 'unpublish', actor)
  await ctx.invalidate()
  await ctx.deps.events?.emit({ type: 'document.unpublished', siteId: ctx.siteId, documentId: row.id, entityUid: ctx.entityUid })
  return ctx.envelopeFor(updated)
}

export async function discardDraft(ctx: MutationCtx, id: string, actor: ActorContext): Promise<DocumentEnvelope> {
  const row = await ctx.mustRow(id), revisions = await ctx.deps.store.listRevisions(id, 200)
  const published = revisions.find((rev) => rev.changeSummary === 'publish') ?? revisions.find((rev) => rev.status === 'published' && rev.changeSummary !== 'update')
  const data = published?.data ?? row.data
  const updated = (await ctx.deps.store.updateDocument(id, { data, status: 'draft', publishedAt: null, version: row.version + 1 })) ?? row
  await ctx.writeRevision(updated, 'discard_draft', actor)
  await ctx.invalidate()
  return ctx.envelopeFor(updated)
}

export async function cloneDocument(ctx: MutationCtx, id: string, actor: ActorContext): Promise<DocumentEnvelope> {
  const row = await ctx.mustRow(id), { entity } = await ctx.common(ctx.siteId, ctx.entityUid)
  const relations = await ctx.deps.store.relationsForDoc(id)
  const relationData = Object.fromEntries([...new Set(relations.map((rel) => rel.fieldName))].map((name) => [name, relations.filter((rel) => rel.fieldName === name).map((rel) => rel.targetDocId)]))
  const data = { ...row.data }, uniqueFields = entity.fields.filter((item) => item.uniqueValue && typeof data[item.name] === 'string')
  for (let attempt = 1; attempt <= 100; attempt += 1) {
    for (const field of uniqueFields) data[field.name] = `${row.data[field.name]}-copy${attempt > 1 ? `-${attempt}` : ''}`
    try { await assertUniqueValues(ctx.deps.store, entity, ctx.siteId, ctx.entityUid, row.locale, data); break }
    catch (error) { if (!(error instanceof ApiError) || error.code !== 'UNIQUE_CONSTRAINT_VIOLATION' || attempt === 100) throw error }
  }
  let slug = row.slug ? `${row.slug}-copy` : null, suffix = 2
  while (slug && await ctx.deps.store.findByIdOrSlug(ctx.siteId, ctx.entityUid, slug, row.locale)) slug = `${row.slug}-copy-${suffix++}`
  const result = await createDocument(ctx, { data, relations: relationData, slug, locale: row.locale, status: 'draft' }, actor)
  const copy = (await ctx.deps.store.updateDocument(result.id, { version: result.version + 1 })) ?? await ctx.mustRow(result.id)
  await ctx.writeRevision(copy, 'clone', actor)
  return ctx.envelopeFor(copy)
}
