const integer = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(number))) : 0
}

export function normalizeCommunityStats(payload) {
  const value = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const stats = value.stats && typeof value.stats === 'object' && !Array.isArray(value.stats) ? value.stats : value
  return {
    siteSlug: typeof stats.siteSlug === 'string' ? stats.siteSlug : '',
    publishedPosts: integer(stats.publishedPosts),
    publishedWikiPages: integer(stats.publishedWikiPages),
    publishedComments: integer(stats.publishedComments),
    totalLikes: integer(stats.totalLikes),
    contributorsCount: integer(stats.contributorsCount),
  }
}

export function normalizeTrendingFeed(payload) {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const rows = Array.isArray(source.items) ? source.items : Array.isArray(source.data) ? source.data : []
  const items = rows.filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => {
    const result = { ...item, likes: integer(item.likes), pinned: item.pinned === true }
    for (const key of ['url', 'href', 'imageUrl', 'thumbnailUrl']) {
      if (typeof result[key] === 'string' && !/^(https?:\/\/|\/|#)/i.test(result[key].trim())) delete result[key]
    }
    return result
  })
  return { siteSlug: typeof source.siteSlug === 'string' ? source.siteSlug : '', items }
}

export function normalizeContributorsGrid(payload) {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const rows = Array.isArray(source.items) ? source.items : Array.isArray(source.data) ? source.data : []
  const items = rows.filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({
    handle: typeof item.handle === 'string' ? item.handle : '',
    displayName: typeof item.displayName === 'string' ? item.displayName : '',
    postCount: integer(item.postCount),
    wikiCount: integer(item.wikiCount),
    totalLikes: integer(item.totalLikes),
  }))
  return { siteSlug: typeof source.siteSlug === 'string' ? source.siteSlug : '', items }
}

export function normalizeTagCloud(payload) {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const rows = Array.isArray(source.items) ? source.items : Array.isArray(source.data) ? source.data : []
  const items = rows.filter((item) => item && typeof item === 'object' && !Array.isArray(item)).map((item) => ({
    tag: typeof item.tag === 'string' ? item.tag.trim().replace(/^#+/, '').trim() : '',
    count: integer(item.count),
  })).filter((item) => item.tag)
  return { siteSlug: typeof source.siteSlug === 'string' ? source.siteSlug : '', items }
}

const safeNeighborUrl = (value) => typeof value === 'string' && (/^\/(?!\/)/.test(value.trim()) || /^https:\/\//i.test(value.trim()))
  && !/[\s<>"']/.test(value.trim())
const neighbor = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const url = value.url ?? value.href
  return safeNeighborUrl(url) ? { ...value, url: url.trim() } : null
}

export function normalizeDocNeighbors(payload) {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  return {
    siteSlug: typeof source.siteSlug === 'string' ? source.siteSlug : '',
    entityUid: typeof source.entityUid === 'string' ? source.entityUid : '',
    slug: typeof source.slug === 'string' ? source.slug : '',
    prev: neighbor(source.prev),
    next: neighbor(source.next),
  }
}

export function normalizeActivityFeed(payload) {
  const source = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const rows = Array.isArray(source.items) ? source.items : Array.isArray(source.data) ? source.data : []
  const items = rows.filter((item) => item && typeof item === 'object' && !Array.isArray(item) && ['post', 'wiki', 'comment'].includes(item.kind)).map((item) => {
    const result = { ...item, likes: integer(item.likes) }
    for (const key of ['url', 'href']) if (result[key] !== undefined && !safeNeighborUrl(result[key])) delete result[key]
    return result
  })
  return { siteSlug: typeof source.siteSlug === 'string' ? source.siteSlug : '', items }
}
