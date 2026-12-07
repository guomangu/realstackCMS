import { readFile, writeFile } from 'node:fs/promises'

const endpoint = (site) => `/api/v1/admin/sites/${encodeURIComponent(site)}/forms`
export function formsListCommand({ client, config, site }) {
  return client.get(endpoint(site ?? config?.siteSlug ?? 'mon-site'))
}
export async function formsExportCommand({ client, config, site, uid, out = `form-${uid}.json` }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const schema = await client.get(`${endpoint(slug)}/${encodeURIComponent(uid)}`)
  await writeFile(out, JSON.stringify(schema, null, 2))
  return { schema, out }
}
export async function formsApplyCommand({ client, config, site, file, read = readFile }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const schema = JSON.parse(await read(file, 'utf8'))
  return client.post(endpoint(slug), schema)
}
export function formSubmissionsCommand({ client, config, site, uid, status }) {
  const suffix = status ? `?moderationStatus=${encodeURIComponent(status)}` : ''
  return client.get(`${endpoint(site ?? config?.siteSlug ?? 'mon-site')}/${encodeURIComponent(uid)}/submissions${suffix}`)
}
export function formModerateCommand({ client, config, site, submissionId, status }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.post(`/api/v1/admin/sites/${encodeURIComponent(slug)}/submissions/${encodeURIComponent(submissionId)}/moderate`, { status })
}
export function formsBulkModerateCommand({ client, config, site, idsCsv, status }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const ids = String(idsCsv ?? '').split(',').map((id) => id.trim()).filter(Boolean)
  return client.post(`/api/v1/admin/sites/${encodeURIComponent(slug)}/submissions/bulk-moderate`, { ids, status })
}

export async function runFormsCommand({ client, config, sub, args, argValue }) {
  const site = argValue(args, '--site')
  const file = args.find((item) => !item.startsWith('--'))
  let result
  if (sub === 'list') result = await formsListCommand({ client, config, site })
  else if (sub === 'export') result = await formsExportCommand({ client, config, site, uid: file, out: argValue(args, '--out') })
  else if (sub === 'apply') result = await formsApplyCommand({ client, config, site, file })
  else if (sub === 'submissions') result = await formSubmissionsCommand({ client, config, site, uid: file, status: argValue(args, '--status') })
  else if (sub === 'moderate') result = await formModerateCommand({ client, config, site, submissionId: file, status: argValue(args, '--status') })
  else if (sub === 'bulk-moderate') result = await formsBulkModerateCommand({ client, config, site, idsCsv: file, status: argValue(args, '--status') })
  else throw new Error(`Unknown forms command: ${sub ?? ''}`)
  console.log(JSON.stringify(result, null, 2))
}
