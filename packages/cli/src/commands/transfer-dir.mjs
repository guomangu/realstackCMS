import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
export async function writeDirectoryBundle(bundle, dir) {
  await mkdir(join(dir, 'entities'), { recursive: true })
  for (const key of ['taxonomies', 'patterns', 'regions']) await writeResource(dir, key, bundle[key] ?? bundle[key[0].toUpperCase() + key.slice(1)])
  for (const key of ['forms', 'siteVariables']) if (key in bundle) await writeFile(join(dir, `${key}.json`), JSON.stringify(bundle[key], null, 2))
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
  const { schemas, entities: _entities, taxonomies, patterns, regions, forms: _forms, siteVariables: _siteVariables, Taxonomies, Patterns, Regions, ...meta } = bundle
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
  const resources = {}
  for (const key of ['taxonomies', 'patterns', 'regions']) resources[key] = await readResource(dir, key)
  for (const key of ['forms', 'siteVariables']) {
    try { resources[key] = JSON.parse(await readFile(join(dir, `${key}.json`), 'utf8')) }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  return { ...meta, schemas, entities, ...resources }
}
async function writeResource(dir, name, records) {
  const folder = join(dir, name)
  await mkdir(folder, { recursive: true })
  const rows = Array.isArray(records) ? records : records ? [records] : []
  await writeFile(join(folder, `${name}.jsonl`), rows.map((row) => JSON.stringify(row)).join('\n') + (rows.length ? '\n' : ''))
}
async function readResource(dir, name) {
  const text = await readFile(join(dir, name, `${name}.jsonl`), 'utf8')
  return text.split('\n').filter(Boolean).map((line) => JSON.parse(line))
}
