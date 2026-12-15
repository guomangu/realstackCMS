import { lstat, mkdir, open, unlink } from 'node:fs/promises'
import { join } from 'node:path'

export const PROJECT_IGNORE = '.env\n.env.*\n!.env.example\n*.pem\n*.key\nrealstack.config.local.json\nnode_modules/\n'

export function projectInstructions(slug) {
  return `# Instructions pour l’agent

Ce projet utilise RealStackCMS. Le site CMS a pour slug \`${slug}\`. Le fichier \`realstack.blueprint.json\` décrit sa structure et ses contenus initiaux.

## Démarrage

1. Définir REALSTACK_CLI avec le chemin absolu de packages/cli/bin/realstack.mjs dans le checkout du CMS. Vérifier \`realstack.config.json\` et définir \`REALSTACK_API_TOKEN\` dans l’environnement avec un jeton autorisé. Garder les secrets hors du dépôt.
2. Examiner le blueprint et exécuter \`node "$REALSTACK_CLI" blueprint apply --dry-run\`.
3. L’application explicite peut publier les contenus du preset. Après validation du plan, exécuter \`node "$REALSTACK_CLI" blueprint apply\`.
4. Ouvrir \`/studio\` sur le domaine du CMS pour administrer le site. Associer et vérifier le domaine dans Studio pour publier à la racine.

Adapter le blueprint aux besoins du projet, relancer le dry-run et vérifier les résultats avant toute application. Les fichiers d’application peuvent être adaptés lorsque le besoin le justifie.
`
}

async function statOrNull(path) {
  try { return await lstat(path) } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

export async function writeProjectFiles(directory, files) {
  const target = await statOrNull(directory)
  if (target && (!target.isDirectory() || target.isSymbolicLink())) throw new Error('Le chemin projet doit être un dossier réel.')
  for (const name of Object.keys(files)) {
    if (await statOrNull(join(directory, name))) throw new Error(`${name} existe déjà. Aucun fichier ne sera remplacé.`)
  }
  await mkdir(directory, { recursive: true })
  const created = []
  try {
    for (const [name, content] of Object.entries(files)) {
      const path = join(directory, name)
      const handle = await open(path, 'wx')
      created.push({ path, stat: await handle.stat() })
      try { await handle.writeFile(content, 'utf8') } finally { await handle.close() }
    }
  } catch (error) {
    for (const file of created.reverse()) {
      const current = await statOrNull(file.path)
      if (current?.dev === file.stat.dev && current?.ino === file.stat.ino) await unlink(file.path)
    }
    throw error
  }
}
