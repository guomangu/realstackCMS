import { BlueprintRequestSchema } from './blueprint.schema.js'
import { RECIPE_CATALOG } from '../canvas/recipe-catalog.js'

type Dict = Record<string, any>
const obj = (v: unknown): Dict => v && typeof v === 'object' && !Array.isArray(v) ? v as Dict : {}
const list = (v: unknown): unknown[] => Array.isArray(v) ? v : []
const field = (v: unknown, i: number): Dict => {
  const f = obj(v), name = f.name ?? f.n ?? `field-${i + 1}`, type = f.fieldType ?? f.t ?? 'string'
  return { ...f, name, label: f.label ?? f.l ?? title(name), fieldType: type, required: f.required ?? f.r ?? false }
}
const title = (s: string) => s.replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase())
function expand(input: Dict): Dict {
  const raw = obj(input.blueprint ?? input), site = obj(raw.site ?? raw.s)
  const recipes = list(raw.recipes ?? raw.r).map(id => RECIPE_CATALOG.find(x => x.id === (typeof id === 'string' ? id : obj(id).id))).filter((x): x is (typeof RECIPE_CATALOG)[number] => !!x)
  const entities = [...recipes.map(r => ({ uid: r.entityUid, displayName: r.title, singularName: r.title, pluralName: r.title, pathPattern: r.path, fields: r.fields })), ...list(raw.entityTypes ?? raw.entities ?? raw.e)].map((value, i) => {
    const e = obj(value), uid = e.uid ?? e.u ?? `entity-${i + 1}`, name = e.displayName ?? e.name ?? e.n ?? title(uid)
    return { ...e, uid, displayName: name, singularName: e.singularName ?? e.one ?? name, pluralName: e.pluralName ?? e.many ?? `${name}s`, fields: list(e.fields ?? e.f).map(field) }
  })
  const cards = recipes.map(r => ({ uid: r.card, name: r.title, entityUid: r.entityUid, slots: {} }))
  const pages = recipes.map(r => ({ slug: r.entityUid, path: r.path.replace(/:[a-z-]+/g, ':slug'), title: r.title, pageKind: 'entity_detail', boundEntityUid: r.entityUid }))
  return { dryRun: input.dryRun ?? false, idempotencyKey: input.idempotencyKey, strategy: input.strategy ?? 'upsert', blueprint: { ...raw, site: { ...site, slug: site.slug ?? site.u ?? raw.slug ?? 'new-site', name: site.name ?? site.n ?? 'New site', themeTokens: site.themeTokens ?? raw.brandKit ?? raw.brand ?? {}, navigation: site.navigation ?? raw.navigation ?? raw.nav ?? [] }, entityTypes: entities,
    components: list(raw.components ?? raw.c), cardTemplates: [...cards, ...list(raw.cardTemplates ?? raw.cards ?? raw.ca)], views: list(raw.views ?? raw.v),
    pages: [...pages, ...list(raw.pages ?? raw.p)], navigation: raw.navigation ?? raw.nav ?? site.navigation,
    taxonomies: [...recipes.map(r => ({ uid: r.taxonomy, name: title(r.taxonomy), terms: r.terms.map(term => ({ slug: term, name: title(term) })) })), ...list(raw.taxonomies ?? raw.tax)], globalRegions: list(raw.globalRegions ?? raw.regions),
    seedDocuments: [...recipes.flatMap(r => r.samples.map(data => ({ entityUid: r.entityUid, data }))), ...list(raw.seedDocuments ?? raw.seedDocs ?? raw.d)],
    forms: [...recipes.map(r => r.form).filter(Boolean), ...list(raw.forms)] } }
}
/** Expands compact specs into the canonical validated blueprint request. */
export function compileMacroBlueprint(input: unknown) {
  const raw = obj(obj(input).blueprint ?? input), recipeInput = list(raw.recipes ?? raw.r)
  const unknownRecipes = recipeInput.map((r, i) => ({ r, i })).filter(({ r }) => !RECIPE_CATALOG.some(x => x.id === (typeof r === 'string' ? r : obj(r).id)))
  const result = BlueprintRequestSchema.safeParse(expand(obj(input)))
  const errors = [...unknownRecipes.map(({ r, i }) => `blueprint.recipes.${i}: unknown recipe ${String(typeof r === 'string' ? r : obj(r).id)}`), ...(result.success ? [] : result.error.issues.map(i => `${i.path.join('.') || '$'}: ${i.message}`))]
  if (errors.length) return { ok: false as const, errors }
  if (!result.success) return { ok: false as const, errors: result.error.issues.map(i => `${i.path.join('.') || '$'}: ${i.message}`) }
  const b = result.data.blueprint
  return { ok: true as const, request: result.data, summary: { site: b.site.slug, entities: b.entityTypes.length, fields: b.entityTypes.reduce((n, e) => n + e.fields.length, 0), taxonomies: b.taxonomies?.length ?? 0, pages: b.pages.length, canvas: b.cardTemplates.length + b.views.length, seedDocs: b.seedDocuments.length } }
}
