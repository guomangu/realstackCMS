import type { SiteStore } from '../admin/site-store.js'
import type { EntityStore } from '../admin/entity-store.types.js'
import type { CardStore } from '../cards/card-repo.js'
import type { ViewStore } from '../views/view-repo.js'
import type { PageStore } from '../pages/page-repo.js'
import type { Blueprint } from './blueprint.schema.js'

export interface ExportDeps {
  sites: SiteStore
  entities: EntityStore
  cards: CardStore
  views: ViewStore
  pages: PageStore
}

/** Exporte un site complet au format Blueprint canonique (Config-as-Code). */
export async function exportSite(deps: ExportDeps, siteId: string): Promise<Blueprint> {
  const site = await deps.sites.findById(siteId)
  if (!site) throw new Error('SITE_NOT_FOUND')
  const entityTypes = await deps.entities.listBySite(siteId)
  const cards = await deps.cards.listBySite(siteId)
  const views = await deps.views.listBySite(siteId)
  const pages = await deps.pages.listBySite(siteId)
  const out = {
    site: {
      slug: site.slug,
      name: site.name,
      domain: site.domain,
      defaultLocale: site.defaultLocale,
      locales: site.locales,
      themeTokens: site.themeTokens,
      navigation: site.navigation,
      seoDefaults: site.seoDefaults,
      status: site.status,
    },
    entityTypes: entityTypes.map((e) => ({
      uid: e.uid,
      displayName: e.displayName,
      singularName: e.singularName,
      pluralName: e.pluralName,
      kind: e.kind,
      icon: e.icon,
      description: e.description,
      slugField: e.slugField,
      hasGeo: e.hasGeo,
      draftAndPublish: e.draftAndPublish,
      i18nEnabled: e.i18nEnabled,
      config: e.config,
      fields: e.fields.map((f) => ({
        name: f.name,
        label: f.label,
        fieldType: f.fieldType,
        required: f.required,
        uniqueValue: f.uniqueValue,
        indexed: f.indexed,
        searchable: f.searchable,
        localized: f.localized,
        defaultValue: f.defaultValue ?? undefined,
        validationRules: f.validationRules,
        relationConfig: f.relationConfig,
        uiHints: f.uiHints,
        position: f.position,
      })),
    })),
    cardTemplates: cards.map((c) => ({
      uid: c.uid,
      name: c.name,
      entityUid: c.entityUid,
      defaultDepth: c.defaultDepth,
      layoutVariant: c.layoutVariant,
      slots: c.slots,
      styleConfig: c.styleConfig,
      interactionConfig: c.interactionConfig,
    })),
    views: views.map((v) => ({
      uid: v.uid,
      name: v.name,
      entityUid: v.entityUid,
      queryConfig: v.queryConfig,
      exposedFilters: v.exposedFilters,
      displayMode: v.displayMode,
      cardTemplateUid: v.cardTemplateUid,
      layoutConfig: v.layoutConfig,
      cacheTtlSec: v.cacheTtlSec,
    })),
    pages: pages.map((p) => ({
      slug: p.slug,
      path: p.path,
      title: p.title,
      pageKind: p.pageKind,
      boundEntityUid: p.boundEntityUid,
      blocks: p.blocks,
      seo: p.seo,
      status: p.status,
      locale: p.locale,
    })),
    seedDocuments: [],
  }
  return out as unknown as Blueprint
}
