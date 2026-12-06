import { readFile as readJson } from 'node:fs/promises'

export async function canvasValidateCommand({ client, config, site, filePath, readFile = readJson }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const content = await readFile(filePath, 'utf8')
  const parsed = JSON.parse(String(content))
  const tree = Array.isArray(parsed) ? parsed : parsed?.tree
  if (!Array.isArray(tree)) throw new Error('Canvas file must contain a tree array')
  return client.post(`/api/v1/admin/sites/${encodeURIComponent(slug)}/canvas/validate`, { tree })
}

export function canvasGenerateCommand({ client, config, site, prompt, entityUid }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.post(`/api/v1/admin/sites/${encodeURIComponent(slug)}/canvas/generate`, {
    prompt,
    ...(entityUid ? { entityUid } : {}),
  })
}
