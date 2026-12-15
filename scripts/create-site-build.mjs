import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateSiteBuild } from '../frontend/scripts/site-build-config.cjs'

const fields = {
  '--slug': 'siteSlug', '--name': 'name', '--api-origin': 'apiOrigin',
  '--ios-id': 'iosBundleIdentifier', '--android-id': 'androidPackage',
  '--eas-project-id': 'easProjectId',
}

export function parseSiteBuildArgs(args) {
  const values = {}
  let out
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i], value = args[i + 1]
    if (!value || value.startsWith('--')) throw new Error('Valeur d’option manquante.')
    if (flag === '--out' && out === undefined) { out = value; continue }
    const key = fields[flag]
    if (!key || Object.hasOwn(values, key)) throw new Error('Option inconnue ou répétée.')
    values[key] = value
  }
  return { site: validateSiteBuild(values), out }
}

export async function createSiteBuild(args) {
  const { site, out } = parseSiteBuildArgs(args)
  const file = out ? resolve(out) : fileURLToPath(new URL('../frontend/site-build.json', import.meta.url))
  await writeFile(file, JSON.stringify(site, null, 2) + '\n', { flag: 'wx' })
  return file
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createSiteBuild(process.argv.slice(2)).then(file => console.log('Configuration créée : ' + file))
    .catch(error => { console.error(error.message); process.exitCode = 1 })
}
