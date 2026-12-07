const clean = (value) => typeof value === 'string' ? value.replace(/[<>]/g, '').slice(0, 4000) : ''

function node(item, depth, maxDepth) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null
  const replies = depth < maxDepth && Array.isArray(item.replies) ? item.replies.map((reply) => node(reply, depth + 1, maxDepth)).filter(Boolean) : []
  const likes = Number(item.likes)
  return {
    id: clean(String(item.id ?? '')),
    author: clean(item.author?.displayName ?? item.author ?? item.handle),
    text: clean(item.text ?? item.content),
    createdAt: clean(item.createdAt),
    likes: Number.isFinite(likes) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(likes))) : 0,
    replies,
  }
}

export function normalizeCommentTree(payload, maxDepth = 3) {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const rows = Array.isArray(source.items) ? source.items : Array.isArray(source.comments) ? source.comments : Array.isArray(source.data) ? source.data : []
  const depth = Number.isFinite(maxDepth) ? Math.max(0, Math.min(20, Math.floor(maxDepth))) : 3
  return { siteSlug: typeof source.siteSlug === 'string' ? source.siteSlug : '', items: rows.map((item) => node(item, 0, depth)).filter(Boolean) }
}
