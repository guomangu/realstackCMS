export async function stagingCommand({ client, sub, args = [] }) {
  const [site, ...rest] = args
  if (!site) throw new Error('siteSlug required')
  const base = `/api/v1/admin/sites/${encodeURIComponent(site)}/staging`
  if (sub === 'list') return client.get(`${base}/environments`)
  if (sub === 'create') {
    const [envName, label, snapshot] = rest
    if (!envName || !label) throw new Error('environment and label required')
    return client.post(`${base}/snapshot`, {
      environment: envName,
      label,
      ...(snapshot ? { content: JSON.parse(snapshot) } : {}),
    })
  }
  if (sub === 'promote') {
    if (!rest[0] || !rest[1]) throw new Error('snapshotId and targetEnvironment required')
    return client.post(`${base}/promote`, { snapshotId: rest[0], targetEnvironment: rest[1] })
  }
  throw new Error(`Unknown staging command: ${sub}`)
}
