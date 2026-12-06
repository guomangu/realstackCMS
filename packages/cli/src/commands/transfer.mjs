import { readFile, writeFile } from 'node:fs/promises'
import { stat } from 'node:fs/promises'
import { readDirectoryBundle, writeDirectoryBundle } from './transfer-dir.mjs'
const value = (args, key) => { const i = args.indexOf(key); return i >= 0 ? args[i + 1] : undefined }
const route = (site, action) => `/api/v1/admin/sites/${encodeURIComponent(site)}/transfer/${action}`
export async function exportCommand({ client, site, out, only, exclude, format = 'json' }) {
  const bundle = await client.post(route(site, 'export'), { only, exclude })
  if (format === 'dir') return writeDirectoryBundle(bundle, out)
  await writeFile(out, JSON.stringify(bundle, null, 2))
  return bundle
}
export async function importCommand({ client, site, file, strategy = 'merge', dryRun = false, format = 'json' }) {
  const isDir = format === 'dir' || (await stat(file).catch(() => null))?.isDirectory()
  const bundle = isDir ? await readDirectoryBundle(file) : JSON.parse(await readFile(file, 'utf8'))
  return client.post(route(site, 'import'), { bundle, strategy, dryRun })
}
export async function transferCommand({ client, from, fromSite, fromToken, to, toSite, toToken, strategy = 'merge', dryRun = false, fetchImpl = globalThis.fetch }) {
  const source = await fetchImpl(`${from.replace(/\/$/, '')}${route(fromSite, 'export')}`, { method: 'POST', headers: { authorization: `Bearer ${fromToken}` } })
  if (!source.ok) throw new Error(`Export HTTP ${source.status}`)
  const bundle = await source.json()
  const response = await fetchImpl(`${to.replace(/\/$/, '')}${route(toSite, 'import')}`, { method: 'POST', headers: { authorization: `Bearer ${toToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ bundle, strategy, dryRun }) })
  if (!response.ok) throw new Error(`Import HTTP ${response.status}`)
  return response.json()
}
export function parseTransferArgs(args) { return { site: value(args, '--site'), out: value(args, '--out') ?? 'realstack-export.json', file: value(args, '--file'), format: value(args, '--format') ?? 'json', strategy: value(args, '--strategy') ?? 'merge', dryRun: args.includes('--dry-run'), only: value(args, '--only'), exclude: value(args, '--exclude'), from: value(args, '--from'), fromSite: value(args, '--from-site'), fromToken: value(args, '--from-token'), to: value(args, '--to'), toSite: value(args, '--to-site'), toToken: value(args, '--to-token') } }
