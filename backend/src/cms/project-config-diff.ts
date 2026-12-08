export type ProjectConfigItem = Record<string, unknown> & { id: string }
export interface ConfigResourceStore {
  list(siteId: string): Promise<ProjectConfigItem[]>
  upsert(siteId: string, item: ProjectConfigItem): Promise<void>
  remove(siteId: string, id: string): Promise<void>
}
export interface ProjectConfigStores {
  entityTypes: ConfigResourceStore; taxonomies: ConfigResourceStore
  routes: ConfigResourceStore; fieldLayouts: ConfigResourceStore
}
export interface ProjectConfigSnapshot {
  entityTypes: ProjectConfigItem[]; taxonomies: ProjectConfigItem[]
  routes: ProjectConfigItem[]; fieldLayouts: ProjectConfigItem[]
}
export interface ConfigDiff { added: ProjectConfigItem[]; changed: ProjectConfigItem[]; removed: string[] }
const keys = ['entityTypes', 'taxonomies', 'routes', 'fieldLayouts'] as const
const normalize = (value: any): any => Array.isArray(value) ? value.map(normalize) :
  value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key])])) : value
const stable = (value: unknown): string => JSON.stringify(normalize(value))

export async function exportProjectConfig(siteId: string, stores: ProjectConfigStores): Promise<ProjectConfigSnapshot> {
  if (!siteId) throw new Error('siteId is required')
  return Object.fromEntries(await Promise.all(keys.map(async (key) => [key, await stores[key].list(siteId)]))) as ProjectConfigSnapshot
}
export function diffProjectConfig(current: ProjectConfigSnapshot, target: ProjectConfigSnapshot) {
  return Object.fromEntries(keys.map((key) => {
    const before = new Map(current[key].map((item) => [item.id, item]))
    const after = new Map(target[key].map((item) => [item.id, item]))
    const diff: ConfigDiff = { added: [], changed: [], removed: [] }
    for (const [id, item] of after) { const prior = before.get(id); if (!prior) diff.added.push(item); else if (stable(prior) !== stable(item)) diff.changed.push(item) }
    diff.removed = [...before.keys()].filter((id) => !after.has(id))
    return [key, diff]
  })) as Record<keyof ProjectConfigSnapshot, ConfigDiff>
}
export async function applyProjectConfig(siteId: string, stores: ProjectConfigStores, target: ProjectConfigSnapshot) {
  const current = await exportProjectConfig(siteId, stores), diff = diffProjectConfig(current, target)
  for (const key of keys) {
    for (const item of [...diff[key].added, ...diff[key].changed]) await stores[key].upsert(siteId, item)
    for (const id of diff[key].removed) await stores[key].remove(siteId, id)
  }
  return diff
}

export function createProjectConfigDiffService(stores: ProjectConfigStores) {
  return {
    export: (siteId: string) => exportProjectConfig(siteId, stores),
    diff: (current: ProjectConfigSnapshot, target: ProjectConfigSnapshot) => diffProjectConfig(current, target),
    apply: (siteId: string, target: ProjectConfigSnapshot) => applyProjectConfig(siteId, stores, target),
  }
}
