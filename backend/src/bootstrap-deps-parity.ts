import type { CmsContext } from './cms/cms-context.js'
import { createDrizzleTaxonomyStore } from './cms/canvas/taxonomy-store.drizzle.js'
import { createDrizzleCanvasStore } from './cms/canvas/canvas-store.drizzle.js'
import { executeView } from './cms/views/view-executor.js'
import { createDrizzleFormStore } from './cms/plugins/builtin/forms/forms-store.drizzle.js'
import { ApiError } from './lib/errors.js'
import { activeReleaseDocuments } from './cms/releases/release-validation.js'
import { PgApiCollectionStore } from './cms/api-collections/api-collection-pg-store.js'
import { createApiCollectionService } from './cms/api-collections/api-collection-service.js'
import { getDb } from './db/client.js'
import { PgAnalyticsFunnelStore } from './cms/analytics/analytics-funnel-store.js'
import { PgCampaignDispatchStore } from './cms/crm/campaign-dispatch-pg-store.js'
export function transferDeps(cms: CmsContext) {
  return { sites: cms.sites, entities: cms.entities, schemaService: cms.schemaService, docs: cms.docStore, media: cms.media, forms: createDrizzleFormStore(), canvas: cms.canvas, pages: cms.pages, cards: cms.cards, views: cms.views,
    documentDeps: { store: cms.docStore, registry: cms.registry, tagCache: cms.tagCache, components: cms.components, events: cms.events } }
}
export const schemaSlugTaken = (cms: CmsContext) => async (siteId: string, uid: string, slug: string) => {
  const entity = await cms.entities.findByUid(siteId, uid)
  if (!entity) return false
  const result = await cms.docStore.queryDocuments({ siteId, entityUid: uid, status: 'all', ast: { kind: 'cmp', field: 'slug', op: '$eq', value: slug }, sort: [], limit: 1, offset: 0, fieldByName: new Map(entity.fields.map((field) => [field.name, field])) })
  return result.total > 0
}
export const canvasDeps = (cms: CmsContext) => ({ taxonomies: { sites: cms.sites, store: createDrizzleTaxonomyStore() }, canvas: { sites: cms.sites, store: cms.canvas, entities: cms.entities, preview: async (siteId: string, props: Record<string, unknown>, context: Record<string, unknown>) => {
  const uid = String(props.entityUid ?? props.entity ?? ''), viewUid = String(props.viewUid ?? props.view ?? '')
  if (viewUid) { const view = await cms.views.findByUid(siteId, viewUid); if (view) { const entity = await cms.entities.findByUid(siteId, view.entityUid); return (await executeView(view, { limit: Number(props.limit ?? 20), sort: typeof props.sort === 'string' ? props.sort : undefined, filters: props.filters as never, currentDocId: String(context.currentDocId ?? '') || undefined, routeEntity: context.routeEntity as Record<string, unknown> }, cms.documents.documents(siteId, view.entityUid))).items.map((d) => ({ ...d, ...d.data, data: d.data, url: (entity?.pathPattern ? entity.pathPattern.replace(':slug', String(d.slug ?? d.id)) : null) ?? `/${view.entityUid}/${d.slug}` })) } }
  if (!uid) return []
  const entity = await cms.entities.findByUid(siteId, uid)
  return (await cms.documents.documents(siteId, uid).findMany({ limit: Number(props.limit ?? 20), sort: typeof props.sort === 'string' ? props.sort : undefined, filters: props.filters as never, status: 'published' })).items.map((d) => ({ ...d, ...d.data, data: d.data, url: (entity?.pathPattern ? entity.pathPattern.replace(':slug', String(d.slug ?? d.id)) : null) ?? `/${uid}/${d.slug}` }))
} } })
export const recipeDeps = (cms: CmsContext) => ({ cms, sites: cms.sites, taxonomies: createDrizzleTaxonomyStore(), forms: createDrizzleFormStore() })
export const apiCollectionsDeps = (cms: CmsContext, authorizer?: import('./cms/auth/authorizer.js').Authorizer) => ({ sites: cms.sites, authorizer, collections: createApiCollectionService(new PgApiCollectionStore(getDb())) })
export const analyticsFunnelDeps = () => new PgAnalyticsFunnelStore(getDb())
export const campaignDispatchDeps = () => new PgCampaignDispatchStore(getDb())
export const linkAuditDeps = (cms: CmsContext, redirects?: import('./cms/seo/redirect-store.js').RedirectStore) => ({ sites: cms.sites, registry: cms.registry, pages: cms.pages, service: cms.documents, redirects })
export const featureStoreDeps = (cms: CmsContext) => ({ emailStudio: cms.emailTemplates, esign: cms.esign, redirectStore: cms.redirects, licenses: cms.licenses, podcasts: cms.podcasts, status: cms.status, experiments: cms.experiments, social: cms.social, portal: cms.portal, invoices: cms.invoices, geoLocator: cms.geoLocator, consent: cms.consent, feedback: cms.feedback, smartTables: cms.smartTables, brandKit: cms.brandKit, webhookPortal: cms.webhookPortal, onboarding: cms.onboarding, taskRunner: cms.taskRunner, loyalty: cms.loyalty, importers: cms.importers, apiMappings: cms.apiMappings, visualFlows: cms.visualFlows, craft: cms.craft, platform: cms.platform })

export const pageReleaseDeps = (cms: CmsContext, releases: import('./cms/releases/release-store.js').ReleaseStore, tx: <T>(fn: () => Promise<T>) => Promise<T>) => ({
  snapshot: async (siteId: string, pageId: string) => {
    const page = await cms.pages.findById(pageId)
    if (!page || page.siteId !== siteId) throw new ApiError(404, 'PAGE_NOT_FOUND', 'Page introuvable.')
    return page
  },
  addItem: (releaseId: string, item: { pageId: string; snapshot: unknown }) => releases.addItem(releaseId, { docRowId: item.pageId, entityUid: '__page__', snapshot: item.snapshot as never }),
  publish: (releaseId: string, publishDocuments: () => Promise<unknown>) => tx(async () => {
    const release = await releases.get(releaseId)
    if (!release) throw new ApiError(404, 'RELEASE_NOT_FOUND', 'Release introuvable.')
    const allItems = await releases.listItems(releaseId), pageItems = allItems.filter((item) => item.entityUid === '__page__')
    const documentItems = allItems.filter((item) => item.entityUid !== '__page__')
    await activeReleaseDocuments(cms.docStore, release.siteId, documentItems)
    for (const item of pageItems) {
      const snapshot = item.snapshot as { id?: string; siteId?: string }, page = await cms.pages.findById(item.docRowId)
      if (snapshot.id !== item.docRowId || snapshot.siteId !== release.siteId || !page || page.siteId !== release.siteId) {
        throw new ApiError(409, 'RELEASE_PAGE_CONFLICT', 'Release page is missing or out of scope.')
      }
    }
    for (const item of pageItems) await releases.removeItem(item.id)
    const result = documentItems.length || !pageItems.length ? await publishDocuments() : { release: await releases.setStatus(releaseId, 'published'), published: [] }
    for (const item of pageItems) {
      const page = item.snapshot as { siteId: string; id: string }
      await cms.pages.upsert(page.siteId, page.id, item.snapshot as never)
      await releases.addItem(releaseId, { docRowId: item.docRowId, entityUid: item.entityUid, snapshot: item.snapshot as never })
    }
    return { ...(result as object), pagesPublished: pageItems.length }
  }),
})
