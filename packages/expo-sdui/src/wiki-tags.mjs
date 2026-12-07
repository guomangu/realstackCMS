export function extractHashtags(text) {
  if (typeof text !== 'string') return []
  const tags = []
  const seen = new Set()
  for (const match of text.matchAll(/#([a-z0-9_-]{2,32})(?![a-z0-9_-])/gi)) {
    const tag = match[1].toLowerCase()
    if (!seen.has(tag)) { seen.add(tag); tags.push(tag); if (tags.length === 20) break }
  }
  return tags
}

export function summarizeRevisionDiff(rev) {
  const revision = rev && typeof rev === 'object' ? rev : {}
  const changed = Array.isArray(revision.changedFields) ? revision.changedFields : Array.isArray(revision.changes) ? revision.changes : revision.changes && typeof revision.changes === 'object' ? Object.keys(revision.changes) : []
  const fields = [...new Set(changed.filter((field) => typeof field === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(field)))].slice(0, 20)
  const changedCount = Number.isFinite(revision.changedCount) ? Math.max(0, revision.changedCount) : fields.length
  const summary = typeof revision.summary === 'string' ? revision.summary.replace(/[<>\u0000-\u001f]/g, '').slice(0, 240) : ''
  const summaryLabel = fields.length ? `Champs modifiés : ${fields.join(', ')}` : summary
  const version = typeof revision.version === 'string' || typeof revision.version === 'number' ? revision.version : null
  return { version, changedCount, summaryLabel }
}
