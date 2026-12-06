import type { SiteStore } from '../admin/site-store.js'
import type { EntityStore } from '../admin/entity-store.types.js'
import type { SchemaService } from '../admin/schema-service.js'
import type { DocumentServiceDeps } from '../documents/document-service.js'
import { createDocumentService } from '../documents/document-service.js'
import type { MediaStore } from '../media/media-repo.js'

export type TransferStage = 'schemas' | 'content' | 'media' | 'config'
export interface TransferBundle { version: 1; site: unknown; stages: Partial<Record<TransferStage, unknown>> }
export interface TransferDeps { sites: SiteStore; entities: EntityStore; schemaService: SchemaService; docs: DocumentServiceDeps['store']; media: MediaStore; documentDeps: DocumentServiceDeps }
export async function exportSite(deps: TransferDeps, siteId: string, opts: { only?: TransferStage[]; exclude?: TransferStage[] } = {}): Promise<TransferBundle> {
  const wanted = (stage: TransferStage) => (!opts.only?.length || opts.only.includes(stage)) && !opts.exclude?.includes(stage), site = await deps.sites.findById(siteId)
  const stages: TransferBundle['stages'] = {}
  if (wanted('schemas')) stages.schemas = await deps.entities.listBySite(siteId)
  if (wanted('content')) stages.content = await Promise.all((await deps.entities.listBySite(siteId)).map(async (entity) => ({ entityUid: entity.uid, documents: (await deps.docs.queryDocuments({ siteId, entityUid: entity.uid, status: 'all', sort: [], limit: 500, offset: 0, fieldByName: new Map(entity.fields.map((f) => [f.name, f])) })).items })))
  if (wanted('media')) stages.media = await deps.media.listBySite(siteId, 500)
  if (wanted('config')) stages.config = site
  return { version: 1, site, stages }
}
export async function importSite(deps: TransferDeps, siteId: string, bundle: TransferBundle, opts: { dryRun?: boolean; strategy?: 'merge' | 'restore' | 'skip' } = {}) {
  const strategy = opts.strategy ?? 'merge', counts = { schemas: 0, documents: 0, skipped: 0 }
  for (const entity of (bundle.stages.schemas as Array<Record<string, any>> | undefined) ?? []) {
    const existing = await deps.entities.findByUid(siteId, String(entity.uid))
    if (existing || strategy === 'skip') { counts.skipped += 1; continue }
    counts.schemas += 1
    if (!opts.dryRun) await deps.schemaService.createEntity(siteId, entity as never, (entity.fields ?? []) as never)
  }
  const service = createDocumentService(deps.documentDeps)
  for (const group of (bundle.stages.content as Array<{ entityUid: string; documents: Array<Record<string, any>> }> | undefined) ?? []) for (const doc of group.documents) {
    counts.documents += 1
    if (!opts.dryRun) await service.documents(siteId, group.entityUid).create({ data: doc.data ?? {}, slug: doc.slug ?? null, locale: doc.locale, status: 'draft' }, { type: 'system', id: 'transfer', scopes: ['*'] })
  }
  return { dryRun: !!opts.dryRun, strategy, counts }
}
