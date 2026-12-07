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
