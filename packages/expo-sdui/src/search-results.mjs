const text = (value) => typeof value === 'string' ? value.trim().slice(0, 2000) : ''
const rows = (payload, keys) => Array.isArray(payload) ? payload : keys.map((key) => payload?.[key]).find(Array.isArray) ?? []

export function normalizeSearchResults(payload = {}) {
  const source = payload && typeof payload === 'object' ? payload : {}
  const items = rows(source, ['items', 'results', 'data']).filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({
    id: text(String(item.id ?? '')), title: text(item.title ?? item.name ?? item.label), excerpt: text(item.excerpt ?? item.summary),
    entityUid: text(item.entityUid ?? item.entity), url: typeof item.url === 'string' && (/^https:\/\//i.test(item.url) || /^\/(?!\/)/.test(item.url)) ? item.url : '',
  }))
  const total = Number(source.total ?? source.count ?? items.length)
  return { items, total: Number.isFinite(total) ? Math.max(0, Math.floor(total)) : items.length }
}

export function normalizePublicTypes(payload = {}) {
  return rows(payload, ['items', 'types', 'entities', 'data']).filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({
    uid: text(item.uid ?? item.entityUid), name: text(item.name ?? item.displayName ?? item.uid),
  })).filter((item) => item.uid)
}
