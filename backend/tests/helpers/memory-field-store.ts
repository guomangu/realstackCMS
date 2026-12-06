import { randomUUID } from 'node:crypto'
import { ApiError } from '../../src/lib/errors.js'
import { fieldRowToDef } from '../../src/cms/admin/mappers.js'
import type { FieldInput, FieldPatch, FieldStore } from '../../src/cms/admin/entity-store.types.js'
type Row = Record<string, unknown>
export function createMemoryFieldStore(now: () => Date) {
  const rows = new Map<string, Map<string, Row>>()
  const fieldsOf = (id: string) => [...(rows.get(id)?.values() ?? [])].sort((a, b) => Number(a.position) - Number(b.position)).map(fieldRowToDef)
  const fields: FieldStore = {
    listByEntity: async (id) => fieldsOf(id),
    findByName: async (id, name) => { const row = rows.get(id)?.get(name); return row ? fieldRowToDef(row) : null },
    add: async (entityTypeId, input: FieldInput) => {
      if (rows.get(entityTypeId)?.has(input.name)) throw new ApiError(409, 'FIELD_CONFLICT', 'Champ déjà existant.')
      const row: Row = { id: randomUUID(), entityTypeId, ...input, required: input.required ?? false, uniqueValue: input.uniqueValue ?? false, indexed: input.indexed ?? false, searchable: input.searchable ?? true, localized: input.localized ?? false, defaultValue: input.defaultValue ?? null, validationRules: input.validationRules ?? {}, relationConfig: input.relationConfig ?? null, uiHints: input.uiHints ?? {}, position: input.position ?? 0, private: input.private ?? false, configurable: input.configurable ?? true, createdAt: now(), updatedAt: now() }
      if (!rows.has(entityTypeId)) rows.set(entityTypeId, new Map())
      rows.get(entityTypeId)!.set(input.name, row)
      return fieldRowToDef(row)
    },
    update: async (id, name, patch: FieldPatch) => { const row = rows.get(id)?.get(name); if (!row) throw new ApiError(404, 'FIELD_NOT_FOUND', 'Champ introuvable.'); Object.assign(row, patch, { updatedAt: now() }); return fieldRowToDef(row) },
    remove: async (id, name) => { if (!rows.get(id)?.delete(name)) throw new ApiError(404, 'FIELD_NOT_FOUND', 'Champ introuvable.') },
  }
  return { fields, fieldsOf }
}
