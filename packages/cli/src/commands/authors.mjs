export function authorsShowCommand({ client, siteSlug, handle }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/authors/${encodeURIComponent(handle)}`)
}

export async function runAuthorsCommand({ client, sub, args }) {
  if (sub !== 'show') throw new Error(`Unknown authors command: ${sub ?? ''}`)
  const [siteSlug, handle] = args
  if (!siteSlug || !handle) throw new Error('Usage: realstack authors show <siteSlug> <handle>')
  console.log(JSON.stringify(await authorsShowCommand({ client, siteSlug, handle }), null, 2))
}
