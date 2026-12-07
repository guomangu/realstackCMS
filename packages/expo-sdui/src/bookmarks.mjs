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

export function normalizeBookmarkButtonNode(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return null
  if (![node.type, node.component, node.name].includes('ui.bookmark_button')) return null
  const props = node.resolvedProps ?? node.props ?? node
  const safe = (value) => typeof value === 'string' ? value.trim().slice(0, 500) : ''
  return { type: 'ui.bookmark_button', entityUid: safe(props.entityUid), docId: safe(props.docId), slug: safe(props.slug), docTitle: safe(props.docTitle), label: safe(props.label) || 'Favori' }
}
