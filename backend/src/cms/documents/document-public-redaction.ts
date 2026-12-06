import type { EntityTypeDef } from '../registry/registry.types.js'
import type { DocumentEnvelope, DocumentPage } from './document.types.js'
const redact = (doc: DocumentEnvelope, entity: EntityTypeDef): DocumentEnvelope => {
  const hidden = new Set(entity.fields.filter((field) => field.private || field.fieldType === 'password').map((field) => field.name))
  return { ...doc, data: Object.fromEntries(Object.entries(doc.data).filter(([name]) => !hidden.has(name))) }
}
export const redactPublicPage = (page: DocumentPage, entity: EntityTypeDef): DocumentPage => ({ ...page, items: page.items.map((doc) => redact(doc, entity)) })
export const redactPublicDocument = (doc: DocumentEnvelope, entity: EntityTypeDef): DocumentEnvelope => redact(doc, entity)
