import { redactPublicDocument } from './document-public-redaction.js'

export const positiveNumber = (value: unknown): number => {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : 0
}
export function slugifyHandle(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9_.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '')
}
export function collectAuthorHandles(data: Record<string, unknown>): string[] {
  const contributors = Array.isArray(data.contributors) ? data.contributors : typeof data.contributors === 'string' ? data.contributors.split(',') : []
  return [data.author, data.username, data.handle, ...contributors].filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim().toLowerCase()).filter(Boolean)
}
export function summarizePublicDoc(raw: any, entity: any, defaultPrefix?: string) {
  const doc = redactPublicDocument(raw, entity)
  const allowed = new Set((entity.fields ?? []).map((field: any) => field.name ?? field.key).filter(Boolean))
  const data = Object.fromEntries(Object.entries(doc.data as Record<string, unknown>).filter(([key]) => allowed.has(key))) as Record<string, unknown>
  const slug = doc.slug ?? doc.id
  const title = String(data.title ?? (entity.mainField ? data[entity.mainField] : undefined) ?? slug)
  const content = data.body ?? data.excerpt ?? data.summary ?? data.description
  const excerpt = (typeof content === 'string' ? content : '').slice(0, 180)
  const url = entity.pathPattern ? entity.pathPattern.replace(':slug', encodeURIComponent(slug)) : `/${defaultPrefix ?? entity.uid}/${encodeURIComponent(slug)}`
  const author = [data.author, data.username, data.handle, ...(Array.isArray(data.contributors) ? data.contributors : typeof data.contributors === 'string' ? data.contributors.split(',') : [])]
    .find((value) => typeof value === 'string' && value.trim())
  return { id: doc.id, slug, title, excerpt, url, likes: positiveNumber(data.likes), pinned: doc.data.pinned === true, createdAt: (doc as any).createdAt ?? null, author: typeof author === 'string' ? author.trim() : null, data }
}
