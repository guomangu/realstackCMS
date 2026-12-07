import type { ViewStore } from '../../src/cms/views/view-repo.js'
import type { ViewConfig, ViewInput } from '../../src/cms/views/view.types.js'
import { ApiError } from '../../src/lib/errors.js'
export function memoryViewStore(views: Map<string, ViewConfig>): ViewStore {
  const key = (siteId: string, uid: string) => `${siteId}:${uid}`
  return {
    listBySite: async (siteId) => [...views.values()].filter((view) => view.siteId === siteId),
    findByUid: async (siteId, uid) => views.get(key(siteId, uid)) ?? null,
    upsert: async (siteId, input: ViewInput) => {
      const k = key(siteId, input.uid), view: ViewConfig = { id: views.get(k)?.id ?? randomUUID(), siteId, uid: input.uid, name: input.name, entityUid: input.entityUid, queryConfig: input.queryConfig ?? {}, exposedFilters: input.exposedFilters ?? [], displayMode: input.displayMode ?? 'grid', cardTemplateUid: input.cardTemplateUid, layoutConfig: input.layoutConfig ?? {}, cacheTtlSec: input.cacheTtlSec ?? 60 }
      views.set(k, view); return view
    },
    softDelete: async (siteId, uid) => { if (!views.delete(key(siteId, uid))) throw new ApiError(404, 'VIEW_NOT_FOUND', 'Vue introuvable.') },
  }
}
import { randomUUID } from 'node:crypto'
