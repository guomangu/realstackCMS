export function communityStatsCommand({ client, siteSlug }) {
  if (!siteSlug) throw new Error('Usage: realstack community stats <siteSlug>')
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/community-stats`)
}

export async function runCommunityCommand({ client, sub, args }) {
  if (sub !== 'stats') throw new Error(`Unknown community command: ${sub ?? ''}`)
  const [siteSlug] = args
  const result = await communityStatsCommand({ client, siteSlug })
  console.log(JSON.stringify(result, null, 2))
}
