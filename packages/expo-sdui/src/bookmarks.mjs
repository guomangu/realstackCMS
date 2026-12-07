const fields = ['id', 'entityUid', 'documentId', 'slug', 'title', 'createdAt']

export function normalizeBookmarkList(payload) {
  const rows = Array.isArray(payload) ? payload : payload?.data ?? payload?.bookmarks ?? []
  if (!Array.isArray(rows)) return []
  const seen = new Set()
  return rows.filter((row) => row && typeof row === 'object' && !Array.isArray(row)).map((row) => {
    const item = Object.fromEntries(fields.map((field) => [field, row[field] ?? null]))
    return item
  }).filter((item) => {
    const key = item.id ?? `${item.entityUid ?? ''}:${item.documentId ?? ''}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
