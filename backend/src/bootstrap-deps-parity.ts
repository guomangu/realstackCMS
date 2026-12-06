import type { CmsContext } from './cms/cms-context.js'
export function transferDeps(cms: CmsContext) {
  return { sites: cms.sites, entities: cms.entities, schemaService: cms.schemaService, docs: cms.docStore, media: cms.media,
    documentDeps: { store: cms.docStore, registry: cms.registry, tagCache: cms.tagCache, components: cms.components, events: cms.events } }
}
export const schemaSlugTaken = (cms: CmsContext) => async (siteId: string, uid: string, slug: string) => {
  const entity = await cms.entities.findByUid(siteId, uid)
  if (!entity) return false
  const result = await cms.docStore.queryDocuments({ siteId, entityUid: uid, status: 'all', ast: { kind: 'cmp', field: 'slug', op: '$eq', value: slug }, sort: [], limit: 1, offset: 0, fieldByName: new Map(entity.fields.map((field) => [field.name, field])) })
  return result.total > 0
}
