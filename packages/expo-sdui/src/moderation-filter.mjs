export function filterModerationItems(items, { status, formUid, query } = {}) {
  if (!Array.isArray(items)) return []
  const needle = typeof query === 'string' ? query.trim().toLocaleLowerCase() : ''
  return items.filter((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false
    if (status && item.moderationStatus !== status) return false
    if (formUid && item.formUid !== formUid) return false
    if (!needle) return true
    let data = ''
    try { data = typeof item.data === 'string' ? item.data : JSON.stringify(item.data ?? '') } catch { data = '' }
    return [item.formName, item.formUid, data].some((value) => typeof value === 'string' && value.toLocaleLowerCase().includes(needle))
  })
}
