export async function auditRoutesCommand({ client, siteSlug }) {
  const paths = ['/health', '/api/v1/plugins']
  if (siteSlug) {
    const site = `/api/v1/admin/sites/${encodeURIComponent(siteSlug)}`
    paths.push(`${site}/forms`, `${site}/submissions`)
  }
  const checks = []
  for (const path of paths) {
    try {
      await client.get(path)
      checks.push({ path, status: 200 })
    } catch (error) {
      checks.push({ path, status: Number.isInteger(error?.status) ? error.status : 0 })
    }
  }
  return { ok: checks.every((check) => check.status >= 200 && check.status < 300), checks }
}
