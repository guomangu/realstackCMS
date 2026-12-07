import { readFile, writeFile } from 'node:fs/promises'

const endpoint = (site) => `/api/v1/admin/sites/${encodeURIComponent(site)}/forms`
export function formsListCommand({ client, config, site }) {
  return client.get(endpoint(site ?? config?.siteSlug ?? 'mon-site'))
}
export async function formsExportSchemaCommand({ client, site, uid, out = `form-${uid}.json`, write = writeFile }) {
  const schema = await client.get(`${endpoint(site)}/${encodeURIComponent(uid)}/export`)
  await write(out, JSON.stringify(schema, null, 2))
  return { schema, out }
}
export async function formsImportSchemaCommand({ client, site, file, read = readFile }) {
  const schema = JSON.parse(await read(file, 'utf8'))
  return client.post(`${endpoint(site)}/import`, schema)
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
export function formStatsCommand({ client, site, uid }) {
  return client.get(`${endpoint(site)}/${encodeURIComponent(uid)}/stats`)
}
export function formsPendingCommand({ client, site, status = 'pending', q, formUid }) {
  if (!['pending', 'draft', 'published', 'rejected'].includes(status)) throw new Error(`Invalid moderation status: ${status}`)
  const query = new URLSearchParams({ moderationStatus: status })
  if (q) query.set('q', q)
  if (formUid) query.set('formUid', formUid)
  return client.get(`/api/v1/admin/sites/${encodeURIComponent(site)}/submissions?${query}`)
}
export async function formsExportSubmissionsCommand({ client, config, site, uid, format = 'json', out, write = writeFile }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const path = `${endpoint(slug)}/${encodeURIComponent(uid)}/submissions/export?format=${encodeURIComponent(format)}`
  if (format === 'csv' && typeof client.getText === 'function') {
    const content = await client.getText(path)
    if (out) { await write(out, content); return { out } }
    return content
  }
  const payload = await client.get(path)
  const rows = Array.isArray(payload) ? payload : payload?.data ?? payload?.submissions ?? []
  const content = typeof payload === 'string' ? payload : format === 'csv' ? rowsToCsv(rows) : JSON.stringify(payload, null, 2)
  if (out) { await write(out, content); return { out } }
  return content
}
function rowsToCsv(rows) {
  if (typeof rows === 'string') return rows
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row ?? {})))]
  const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  return [keys.map(quote).join(','), ...rows.map((row) => keys.map((key) => quote(row?.[key])).join(','))].join('\n')
}
export const FORMS_HANDLERS = {
  'export-schema': (c) => formsExportSchemaCommand({ client: c.client, site: c.positional[0], uid: c.positional[1], out: c.argValue(c.args, '--out') }), 'import-schema': (c) => formsImportSchemaCommand({ client: c.client, site: c.positional[0], file: c.positional[1] }), stats: (c) => formStatsCommand({ client: c.client, site: c.positional[0], uid: c.positional[1] }),
  pending: (c) => formsPendingCommand({ client: c.client, site: c.positional[0], status: c.argValue(c.args, '--status') ?? 'pending', q: c.argValue(c.args, '--q'), formUid: c.argValue(c.args, '--form') }), list: (c) => formsListCommand({ client: c.client, config: c.config, site: c.site }), export: (c) => formsExportCommand({ client: c.client, config: c.config, site: c.site, uid: c.file, out: c.argValue(c.args, '--out') }),
  apply: (c) => formsApplyCommand({ client: c.client, config: c.config, site: c.site, file: c.file }), submissions: (c) => formSubmissionsCommand({ client: c.client, config: c.config, site: c.site, uid: c.file, status: c.argValue(c.args, '--status') }), moderate: (c) => formModerateCommand({ client: c.client, config: c.config, site: c.site, submissionId: c.file, status: c.argValue(c.args, '--status') }),
  'bulk-moderate': (c) => formsBulkModerateCommand({ client: c.client, config: c.config, site: c.site, idsCsv: c.file, status: c.argValue(c.args, '--status') }), 'export-submissions': (c) => formsExportSubmissionsCommand({ client: c.client, config: c.config, site: c.site, uid: c.file, format: c.argValue(c.args, '--format') ?? 'json', out: c.argValue(c.args, '--out') }),
}

export async function runFormsCommand({ client, config, sub, args, argValue }) {
  const site = argValue(args, '--site')
  const file = args.find((item) => !item.startsWith('--'))
  const positional = args.filter((item, index) => !item.startsWith('--') && !args[index - 1]?.startsWith('--'))
  const handler = FORMS_HANDLERS[sub]
  if (!handler) throw new Error(`Unknown forms command: ${sub ?? ''}`)
  const result = await handler({ client, config, site, file, positional, args, argValue })
  console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2))
}
