import { auditDlqCommand } from './dlq.mjs'
import { auditHygieneCommand } from './audit-hygiene.mjs'
import { auditRoutesCommand } from './audit-routes.mjs'

export async function auditCommand({ client, site, limit = 100, action, format = 'table' }) {
  const query = new URLSearchParams({ limit: String(limit) })
  if (action) query.set('action', action)
  const result = await client.get(`/api/v1/admin/sites/${encodeURIComponent(site)}/audit-logs?${query}`)
  const rows = result.data ?? result.logs ?? result
  if (format === 'json') return JSON.stringify(rows, null, 2)
  if (format === 'csv') return [Object.keys(rows[0] ?? {}).join(','), ...rows.map((r) => Object.values(r).join(','))].join('\n')
  return rows.map((r) => `${r.createdAt ?? ''} ${r.action ?? ''} ${r.actor ?? ''}`).join('\n')
}

export function auditLinksCommand({ client, config, site }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.get(`/api/v1/admin/sites/${encodeURIComponent(slug)}/audit/links`)
}
export function auditWikiHistoryCommand({ client, config, site, slug }) {
  const siteSlug = site ?? config?.siteSlug ?? 'mon-site'
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/wiki-history/${encodeURIComponent(slug)}`)
}
export function auditSiteCommand({ client, config, site }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.get(`/api/v1/admin/sites/${encodeURIComponent(slug)}/health`)
}
export async function runAuditCommand({ client, config, sub, args, argValue, cwd }) {
  const site = argValue(args, '--site')
  if (sub === 'hygiene') {
    const report = await auditHygieneCommand({ cwd, dir: argValue(args, '--dir'), max: Number(argValue(args, '--max') ?? 100) })
    console.log(JSON.stringify(report, null, 2))
    if (!report.ok) process.exitCode = 1
    return
  }
  if (sub === 'routes') return console.log(JSON.stringify(await auditRoutesCommand({ client, siteSlug: args.find((item, index) => !item.startsWith('--') && args[index - 1] !== '--site') }), null, 2))
  if (sub === 'site') return console.log(JSON.stringify(await auditSiteCommand({ client, config, site: args[0] ?? site }), null, 2))
  if (sub === 'wiki-history') {
    const slug = args.find((item, index) => !item.startsWith('--') && args[index - 1] !== '--site')
    return console.log(JSON.stringify(await auditWikiHistoryCommand({ client, config, site, slug }), null, 2))
  }
  if (sub === 'links') return console.log(JSON.stringify(await auditLinksCommand({ client, config, site }), null, 2))
  if (sub === 'dlq') return console.log(JSON.stringify(await auditDlqCommand({ client, config, site, status: argValue(args, '--status'), replayAll: args.includes('--replay-all') }), null, 2))
  console.log(await auditCommand({ client, site: site ?? config?.siteSlug, limit: argValue(args, '--limit'), action: argValue(args, '--action'), format: argValue(args, '--format') }))
}
