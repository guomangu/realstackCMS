export function contentReactCommand({ client, config, site, entity, docId, type = 'like', delta }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.post(`/api/v1/cms/${encodeURIComponent(slug)}/${encodeURIComponent(entity)}/${encodeURIComponent(docId)}/react`, { type, ...(delta === undefined ? {} : { delta: Number(delta) }) })
}

export async function runContentCommand({ client, config, sub, args, argValue }) {
  if (sub !== 'react') throw new Error(`Unknown content command: ${sub ?? ''}`)
  const positionals = args.filter((arg, index) => !arg.startsWith('--') && !['--site', '--type', '--delta'].includes(args[index - 1]))
  const result = await contentReactCommand({ client, config, site: argValue(args, '--site'), entity: positionals[0], docId: positionals[1], type: argValue(args, '--type') ?? 'like', delta: argValue(args, '--delta') })
  console.log(JSON.stringify(result, null, 2))
}

export function docsRollbackCommand({ client, siteSlug, entityUid, docId, version }) {
  return client.post(`/api/v1/cms/${encodeURIComponent(siteSlug)}/${encodeURIComponent(entityUid)}/${encodeURIComponent(docId)}/revisions/${encodeURIComponent(version)}/rollback`, {})
}

export function runDocsCommand({ client, sub, args }) {
  if (sub === 'markdown') return docsMarkdownCommand({ client, siteSlug: args[0], entityUid: args[1], slug: args[2] })
  if (sub !== 'rollback') throw new Error(`Unknown docs command: ${sub ?? ''}`)
  const [siteSlug, entityUid, docId, version] = args
  return docsRollbackCommand({ client, siteSlug, entityUid, docId, version })
}
export function docsMarkdownCommand({ client, siteSlug, entityUid, slug }) {
  const path = `/api/v1/render/${encodeURIComponent(siteSlug)}/markdown/${encodeURIComponent(entityUid)}/${encodeURIComponent(slug)}`
  return typeof client.getText === 'function' ? client.getText(path) : client.get(path)
}
