import type { FormDef, Submission } from './forms-store.js'
import type { ActorContext } from '../../../auth/authorizer.js'
import type { DocumentStatus } from '../../../documents/document.types.js'
const actor: ActorContext = { type: 'system', id: 'forms-content-creator', scopes: ['*'] }
export async function createMappedContent(docs: { documents: (siteId: string, entityUid: string) => { create: (input: { data: Record<string, unknown>; status: DocumentStatus }, actor: ActorContext) => Promise<{ id: string }>; update: (id: string, input: { data: Record<string, unknown> }, actor: ActorContext) => Promise<unknown> } }, form: FormDef, submission: Submission): Promise<string | undefined> {
  const mapping = form.contentMapping as { enabled?: boolean; mode?: string; targetStatus?: string; entityUid?: string; targetEntity?: string; fields?: Record<string, string | { entityField: string; source?: string }>; fieldMap?: { formField: string; entityField: string; source?: string }[] } | null
  const entityUid = mapping?.entityUid ?? mapping?.targetEntity ?? form.entityUid
  if (!mapping?.enabled || !entityUid) return undefined
  const all = { ...submission.data, ...(submission.computed ?? {}) }, fields: Record<string, unknown> = {}
  for (const [name, spec] of Object.entries(mapping.fields ?? {})) { const to = typeof spec === 'string' ? spec : spec.entityField; const source = typeof spec === 'string' ? 'data' : spec.source; fields[to] = source === 'computed' ? submission.computed?.[name] : all[name] }
  for (const item of mapping.fieldMap ?? []) fields[item.entityField] = item.source === 'computed' ? submission.computed?.[item.formField] : all[item.formField]
  const service = docs.documents(submission.siteId, entityUid)
  if (mapping.mode === 'update' || mapping.mode === 'upsert') { const id = submission.targetDocumentId; if (id) { await service.update(id, { data: fields }, actor); return id } }
  const doc = await service.create({ data: fields, status: mapping.targetStatus === 'published' ? 'published' : 'draft' }, actor)
  return doc.id
}
