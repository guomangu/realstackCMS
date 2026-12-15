import { resolve } from 'node:path'
import { createApiClient } from '../http.mjs'
import { projectOptions } from './project-options.mjs'
import { withProjectHome } from './project-home.mjs'
import { PROJECT_IGNORE, projectInstructions, writeProjectFiles } from './project-files.mjs'

const json = (value) => `${JSON.stringify(value, null, 2)}\n`

/** Prépare les fichiers locaux après compilation sans appliquer le blueprint distant. */
export async function projectInitCommand({ cwd = process.cwd(), config, client, args }) {
  const options = projectOptions(args, config)
  const { directory, slug, preset, name, baseUrl } = options
  const path = resolve(cwd, directory)
  const api = client ?? createApiClient({ baseUrl, token: config.token })
  const result = await api.post('/api/v1/ai/site-presets/compile', { preset, slug, ...(name ? { name } : {}), dryRun: true })
  const blueprint = result?.request?.blueprint
  if (!result?.compiled || !blueprint || blueprint.site?.slug !== slug || !Array.isArray(blueprint.entityTypes) || !Array.isArray(blueprint.pages)) {
    throw new Error('Réponse de compilation invalide. Aucun fichier créé.')
  }
  await writeProjectFiles(path, {
    'realstack.blueprint.json': json(withProjectHome(blueprint)),
    'realstack.config.json': json({ baseUrl, siteSlug: slug }),
    'AGENTS.md': projectInstructions(slug),
    '.gitignore': PROJECT_IGNORE,
  })
  return { directory: path, siteSlug: slug, preset }
}
