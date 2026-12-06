import { ApiError } from '../../lib/errors.js'
import type { EntityTypeDef } from '../registry/registry.types.js'
import type { DocumentStore } from './document-store.types.js'

export async function assertUniqueValues(store: DocumentStore, entity: EntityTypeDef, siteId: string,
  entityUid: string, locale: string, data: Record<string, unknown>, exceptId?: string): Promise<void> {
  const fieldByName = new Map(entity.fields.map((field) => [field.name, field]))
  for (const field of entity.fields.filter((item) => item.uniqueValue)) {
    const value = data[field.name]
    if (value === undefined || value === null) continue
    const ast = { kind: 'and' as const, children: [
      { kind: 'cmp' as const, field: field.name, op: '$eq' as const, value },
      ...(exceptId ? [{ kind: 'cmp' as const, field: 'id', op: '$ne' as const, value: exceptId }] : []),
    ] }
    const found = await store.queryDocuments({ siteId, entityUid, locale, ast, sort: [], limit: 1, offset: 0, fieldByName })
    if (found.total > 0) throw new ApiError(409, 'UNIQUE_CONSTRAINT_VIOLATION', `Valeur déjà utilisée pour ${field.name}.`)
  }
}
