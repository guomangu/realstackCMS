import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
export async function writeDirectoryBundle(bundle, dir) {
  await mkdir(join(dir, 'entities'), { recursive: true })
  await writeFile(join(dir, 'schemas.json'), JSON.stringify(bundle.schemas ?? [], null, 2))
  const entities = {}
  if (Array.isArray(bundle.entities)) {
    for (const row of bundle.entities) (entities[row.entityUid ?? 'default'] ??= []).push(row)
  } else Object.assign(entities, bundle.entities ?? {})
  for (const [name, rows] of Object.entries(entities)) {
    const safe = encodeURIComponent(name)
    const lines = (Array.isArray(rows) ? rows : [rows]).map((row) => JSON.stringify(row)).join('\n')
    await writeFile(join(dir, 'entities', `${safe}.jsonl`), lines ? `${lines}\n` : '')
  }
  const { schemas, entities: _entities, ...meta } = bundle
  await writeFile(join(dir, 'meta.json'), JSON.stringify(meta, null, 2))
  return dir
}
export async function readDirectoryBundle(dir) {
  const schemas = JSON.parse(await readFile(join(dir, 'schemas.json'), 'utf8'))
  const meta = JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8'))
  const entities = {}
  for (const file of await readdir(join(dir, 'entities'))) {
    if (!file.endsWith('.jsonl')) continue
    const data = await readFile(join(dir, 'entities', file), 'utf8')
    entities[decodeURIComponent(file.slice(0, -6))] = data.split('\n').filter(Boolean).map((line) => JSON.parse(line))
  }
  return { ...meta, schemas, entities }
}
