import { enabledLocalesOf, normalizeLocale, type SiteLocaleInfo } from '../i18n/locale-service.js'

type Obj = Record<string, any>
/** Publishes discovery documents from published pages and public schema only. */
export function generatePublicAiManifest(input: { site: Obj; pages: Obj[]; entities: Obj[] }) {
  if (input.site?.status !== 'published') return null
  const enabledLocales = new Set(enabledLocalesOf(input.site as SiteLocaleInfo))
  const pages = input.pages.filter(p => p.status === 'published' && enabledLocales.has(normalizeLocale(p.locale))).map(p => ({ slug: p.slug, path: p.path, title: p.title, pageKind: p.pageKind, boundEntityUid: p.boundEntityUid, locale: p.locale }))
  const entities = input.entities.filter(e => e.status !== 'draft' && e.public !== false && e.private !== true && e.config?.public !== false && e.config?.private !== true).map(e => ({
    uid: e.uid, name: e.displayName, path: e.pathPattern ?? null,
    fields: (e.fields ?? []).filter((f: Obj) => f.private !== true && f.public !== false && f.config?.public !== false && f.config?.private !== true).map((f: Obj) => ({ name: f.name, type: f.fieldType, required: !!f.required })),
  }))
  const routes = [...pages.map(p => ({ path: p.path, locale: p.locale, kind: p.pageKind, entityUid: p.boundEntityUid })), ...entities.filter(e => e.path).map(e => ({ path: e.path, kind: 'entity', entityUid: e.uid }))]
  const aiManifest = { site: { slug: input.site.slug, name: input.site.name, defaultLocale: input.site.defaultLocale }, pages, entities, routes }
  const llmsTxt = [`# ${aiManifest.site.name ?? 'Site'}`, '', `Site: ${aiManifest.site.slug ?? ''}`, '', '## Public pages', ...pages.map(p => `- ${p.path} — ${p.title} (${p.locale})`), '', '## Public entities', ...entities.map(e => `- ${e.uid}: ${e.fields.map((f: Obj) => `${f.name}:${f.type}`).join(', ')}`), '', '## Routes', ...routes.map(r => `- ${r.path} (${r.kind})`), ''].join('\n')
  return { llmsTxt, aiManifest }
}
