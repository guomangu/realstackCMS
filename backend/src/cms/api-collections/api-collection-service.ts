import { randomUUID } from 'node:crypto'
export type CollectionRequest = { id: string; name: string; protocol: 'graphql' | 'rest'; method?: string; url: string; headers?: Record<string, string>; body?: unknown }
export type ApiCollection = { id: string; siteId: string; name: string; requests: CollectionRequest[]; environments: Record<string, Record<string, string>> }
export interface ApiCollectionStore { list(siteId: string): Promise<ApiCollection[]>; get(siteId: string, id: string): Promise<ApiCollection | null>; save(collection: ApiCollection): Promise<ApiCollection>; remove(siteId: string, id: string): Promise<boolean> }
export type ApiCollectionService = ReturnType<typeof createApiCollectionService>
export class InMemoryApiCollectionStore implements ApiCollectionStore {
  private rows: ApiCollection[] = []
  async list(siteId: string) { return this.rows.filter((row) => row.siteId === siteId) }
  async get(siteId: string, id: string) { return this.rows.find((row) => row.siteId === siteId && row.id === id) ?? null }
  async save(value: ApiCollection) { const row = { ...value }; this.rows = this.rows.filter((item) => item.id !== row.id); this.rows.push(row); return row }
  async remove(siteId: string, id: string) { const before = this.rows.length; this.rows = this.rows.filter((row) => row.siteId !== siteId || row.id !== id); return this.rows.length < before }
}
const resolve = (value: any, env: Record<string, string>): any => typeof value === 'string' ? value.replace(/\{\{env\.([A-Za-z0-9_]+)\}\}/g, (_m, key) => { if (!(key in env)) throw new Error(`Unknown environment variable: ${key}`); return env[key]! }) : Array.isArray(value) ? value.map((item) => resolve(item, env)) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item, env)])) : value
export function createApiCollectionService(store: ApiCollectionStore) {
  return {
    list: (siteId: string) => store.list(siteId),
    async create(siteId: string, name: string) { if (!name.trim()) throw new Error('Collection name required'); return store.save({ id: randomUUID(), siteId, name: name.trim(), requests: [], environments: {} }) },
    async update(siteId: string, id: string, patch: Partial<Pick<ApiCollection, 'name' | 'requests' | 'environments'>>) { const current = await store.get(siteId, id); if (!current) throw new Error('Collection not found'); return store.save({ ...current, ...patch, id, siteId }) },
    remove: (siteId: string, id: string) => store.remove(siteId, id),
    async resolveRequest(siteId: string, id: string, requestId: string, environment: string) {
      const collection = await store.get(siteId, id), request = collection?.requests.find((item) => item.id === requestId)
      if (!collection || !request) throw new Error('Collection request not found')
      const env = collection.environments[environment]; if (!env) throw new Error('Environment not found')
      return resolve(request, env) as CollectionRequest
    },
  }
}
