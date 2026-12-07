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
