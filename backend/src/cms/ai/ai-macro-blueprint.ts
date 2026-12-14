import { BlueprintRequestSchema } from './blueprint.schema.js'
import { RECIPE_CATALOG } from '../canvas/recipe-catalog.js'
import { recipeCardSlots, recipeDetailTree, recipeHomeTree } from '../canvas/recipes.js'

type Dict = Record<string, any>
const obj = (v: unknown): Dict => v && typeof v === 'object' && !Array.isArray(v) ? v as Dict : {}
const list = (v: unknown): unknown[] => Array.isArray(v) ? v : []
const slugField = (name: string) => name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)
const recipeFields = (fields: Record<string, unknown>[]) => fields.map(item => ({ ...item, name: slugField(String(item.name)) }))
const recipeData = (data: Record<string, unknown>, fields: Record<string, unknown>[]) => Object.fromEntries(
  Object.entries(data).map(([name, value]) => [fields.some(item => item.name === name) ? slugField(name) : name, value]),
)
const recipeForm = (form: Record<string, unknown>) => {
  const contentMapping = obj(form.contentMapping), fields = obj(contentMapping.fields)
  return { ...form, contentMapping: { ...contentMapping, fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, typeof value === 'string' ? slugField(value) : value])) } }
}
const field = (v: unknown, i: number): Dict => {
  const f = obj(v), name = f.name ?? f.n ?? `field-${i + 1}`, type = f.fieldType ?? f.t ?? 'string'
  return { ...f, name, label: f.label ?? f.l ?? title(name), fieldType: type, required: f.required ?? f.r ?? false }
}
const title = (s: string) => s.replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase())
const mergeBy = (defaults: Dict[], supplied: unknown[], key: (item: Dict) => string) => {
  const rows = new Map(defaults.map(item => [key(item), item]))
  for (const value of supplied) { const item = obj(value); rows.set(key(item), item) }
  return [...rows.values()]
}

function expand(input: Dict): Dict {
  const raw = obj(input.blueprint ?? input), site = obj(raw.site ?? raw.s)
  const recipes = list(raw.recipes ?? raw.r).map(id => RECIPE_CATALOG.find(x => x.id === (typeof id === 'string' ? id : obj(id).id))).filter((x): x is (typeof RECIPE_CATALOG)[number] => !!x)
  const recipeEntities = recipes.flatMap(r => [
    { uid: r.entityUid, displayName: r.title, singularName: r.title, pluralName: r.title, pathPattern: r.path, fields: r.fields },
    ...(r.secondary ? [{ uid: r.secondary.entityUid, displayName: r.secondary.title, singularName: r.secondary.title, pluralName: r.secondary.title, pathPattern: r.secondary.path, fields: recipeFields(r.secondary.fields) }] : []),
    ...(r.supportingEntities ?? []).map((entity) => ({ uid: entity.entityUid, displayName: entity.title, singularName: entity.title, pluralName: entity.title, pathPattern: entity.path, fields: recipeFields(entity.fields) })),
  ])
  const entities = [...recipeEntities, ...list(raw.entityTypes ?? raw.entities ?? raw.e)].map((value, i) => {
    const e = obj(value), uid = e.uid ?? e.u ?? `entity-${i + 1}`, name = e.displayName ?? e.name ?? e.n ?? title(uid)
    return { ...e, uid, displayName: name, singularName: e.singularName ?? e.one ?? name, pluralName: e.pluralName ?? e.many ?? `${name}s`, fields: list(e.fields ?? e.f).map(field) }
  })
  const cards = recipes.map(r => ({ uid: r.card, name: r.title, entityUid: r.entityUid, slots: r.id === 'social-community' ? recipeCardSlots(r.fields) : {} }))
  const social = recipes.filter(r => r.id === 'social-community')
  const siteVariables = { ...obj(site.siteVariables), ...(social.length ? { recipeId: 'social-community' } : {}) }
  const views = social.map(r => ({ uid: `view-${r.entityUid}`, name: r.title, entityUid: r.entityUid, cardTemplateUid: r.card, displayMode: 'carousel', filterLogic: 'AND', viewMode: 'card', queryConfig: { limit: 6 } }))
  const detailPages = recipes.map(r => ({
    slug: r.entityUid, path: r.path.replace(/:[a-z-]+/g, ':slug'), title: r.title, pageKind: 'entity_detail', boundEntityUid: r.entityUid,
    ...(r.id === 'social-community' ? { tree: recipeDetailTree(r.entityUid, String(r.secondary?.form.uid ?? r.form?.uid ?? ''), String(r.secondary?.form.name ?? r.form?.name ?? 'Contribuer')) } : {}),
  }))
  const homePages = social.map(r => ({ slug: 'home', path: '/', title: r.title, pageKind: 'static', tree: recipeHomeTree(r) }))
  const pages = mergeBy([...homePages, ...detailPages], list(raw.pages ?? raw.p), item => String(item.path ?? item.slug))
  const forms = recipes.flatMap(r => [r.form, r.secondary ? recipeForm(r.secondary.form) : undefined].filter(Boolean))
  const seeds = recipes.flatMap(r => [
    ...r.samples.map(data => ({ entityUid: r.entityUid, data })),
    ...(r.secondary?.samples.map(data => ({ entityUid: r.secondary!.entityUid, data: recipeData(data, r.secondary!.fields) })) ?? []),
    ...(r.supportingEntities ?? []).flatMap(entity => entity.samples.map(data => ({ entityUid: entity.entityUid, data: recipeData(data, entity.fields) }))),
  ])
  return { dryRun: input.dryRun ?? false, idempotencyKey: input.idempotencyKey, strategy: input.strategy ?? 'upsert', blueprint: {
    ...raw,
    site: { ...site, slug: site.slug ?? site.u ?? raw.slug ?? 'new-site', name: site.name ?? site.n ?? 'New site', themeTokens: site.themeTokens ?? raw.brandKit ?? raw.brand ?? {}, siteVariables, navigation: site.navigation ?? raw.navigation ?? raw.nav ?? [] },
    entityTypes: entities, components: list(raw.components ?? raw.c),
    cardTemplates: mergeBy(cards, list(raw.cardTemplates ?? raw.cards ?? raw.ca), item => String(item.uid)),
    views: mergeBy(views, list(raw.views ?? raw.v), item => String(item.uid)), pages,
    navigation: raw.navigation ?? raw.nav ?? site.navigation,
    taxonomies: [...recipes.map(r => ({ uid: r.taxonomy, name: title(r.taxonomy), terms: r.terms.map(term => ({ slug: term, name: title(term) })) })), ...list(raw.taxonomies ?? raw.tax)],
    globalRegions: list(raw.globalRegions ?? raw.regions),
    seedDocuments: [...seeds, ...list(raw.seedDocuments ?? raw.seedDocs ?? raw.d)],
    forms: mergeBy(forms.map(obj), list(raw.forms), item => String(item.uid)),
  } }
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
