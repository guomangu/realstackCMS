import type { EntityStore, FieldStore, FieldInput, EntityTypeInput } from './admin/entity-store.types.js'
import type { PageStore } from './pages/page-repo.js'
import type { TaxonomyStore } from './canvas/taxonomy-store.js'
import type { ProjectConfigItem, ProjectConfigStores } from './project-config-diff.js'

type Deps = { entities: EntityStore; fields: FieldStore; pages: PageStore; taxonomies: TaxonomyStore }
const config = (value: unknown) => value as ProjectConfigItem
const fieldInput = (field: Record<string, unknown>) => Object.fromEntries(['name','label','fieldType','required','uniqueValue','indexed','searchable','localized','defaultValue','validationRules','relationConfig','uiHints','position','private','configurable','tabName','widthPct','conditionJson','helpText','reusableFieldId'].filter((key) => key in field).map((key) => [key, field[key]])) as unknown as FieldInput

export function createProjectConfigStores(deps: Deps): ProjectConfigStores {
  const entityTypes = {
    list: async (siteId: string) => (await deps.entities.listBySite(siteId)).map((item) => config({ ...item, id: item.uid })),
    upsert: async (siteId: string, value: ProjectConfigItem) => {
      const { id, fields: rawFields = [], ...valueInput } = value as ProjectConfigItem & EntityTypeInput & { fields?: FieldInput[] }
      const input: EntityTypeInput = Object.fromEntries(['uid','displayName','singularName','pluralName','kind','icon','description','slugField','hasGeo','draftAndPublish','i18nEnabled','config','groupId','mainField','listConfig','editConfig','pathPattern'].filter((key) => key in valueInput).map((key) => [key, valueInput[key as keyof EntityTypeInput]])) as unknown as EntityTypeInput
      const fields = rawFields.map((field) => fieldInput(field as unknown as Record<string, unknown>))
      const current = await deps.entities.findByUid(siteId, input.uid)
      const entityInput = input
      const entity = current ? await deps.entities.update(current.id, entityInput) : await deps.entities.create(siteId, entityInput, fields)
      if (current) await syncFields(deps.fields, entity.id, fields)
    },
    remove: async (siteId: string, id: string) => { const item = await deps.entities.findByUid(siteId, id); if (item) await deps.entities.softDelete(item.id) },
  }
  const taxonomies = {
    list: async (siteId: string) => Promise.all((await deps.taxonomies.list(siteId)).map(async (item) => config({ ...item, id: item.uid, terms: await deps.taxonomies.listTerms(siteId, item.id) }))),
    upsert: async (siteId: string, value: ProjectConfigItem) => {
      const { id, terms = [], ...input } = value as ProjectConfigItem & { uid: string; name: string; terms?: Record<string, unknown>[] }
      const old = (await deps.taxonomies.list(siteId)).find((item) => item.uid === id)
      if (old) { for (const term of await deps.taxonomies.listTerms(siteId, old.id)) await deps.taxonomies.removeTerm(siteId, term.id); await deps.taxonomies.remove(siteId, old.id) }
      const created = await deps.taxonomies.create(siteId, { ...input, uid: id })
      for (const term of terms) await deps.taxonomies.addTerm(siteId, created.id, term)
    },
    remove: async (siteId: string, id: string) => { const item = (await deps.taxonomies.list(siteId)).find((row) => row.uid === id); if (item) { for (const term of await deps.taxonomies.listTerms(siteId, item.id)) await deps.taxonomies.removeTerm(siteId, term.id); await deps.taxonomies.remove(siteId, item.id) } },
  }
  const routes = {
    list: async (siteId: string) => (await deps.pages.listBySite(siteId)).map((item) => config({ id: item.id, slug: item.slug, path: item.path, title: item.title, pageKind: item.pageKind, boundEntityUid: item.boundEntityUid, blocks: item.blocks, tree: item.tree, seo: item.seo, status: item.status, locale: item.locale })),
    upsert: async (siteId: string, item: ProjectConfigItem) => { const { id, ...input } = item; await deps.pages.upsert(siteId, id, input as never) },
    remove: async (_siteId: string, id: string) => deps.pages.softDelete(_siteId, id),
  }
  const fieldLayouts = {
    list: async (siteId: string) => (await Promise.all((await deps.entities.listBySite(siteId)).map(async (entity) => (await deps.fields.listByEntity(entity.id)).map((field) => config({ ...fieldInput(field as unknown as Record<string, unknown>), id: `${entity.uid}:${field.name}`, entityUid: entity.uid }))))).flat(),
    upsert: async (siteId: string, item: ProjectConfigItem) => {
      const value = item as ProjectConfigItem & { entityUid: string; name: string; fieldType: FieldInput['fieldType'] }
      const entity = await deps.entities.findByUid(siteId, value.entityUid); if (!entity) throw new Error(`Entity ${value.entityUid} not found`)
      const { id, entityUid, ...rawField } = value
      const field = fieldInput(rawField), old = await deps.fields.findByName(entity.id, value.name)
      if (old) { const { name, fieldType, ...patch } = field; await deps.fields.update(entity.id, name, patch) }
      else await deps.fields.add(entity.id, field)
    },
    remove: async (siteId: string, id: string) => { const [entityUid, name] = id.split(':'); const entity = await deps.entities.findByUid(siteId, entityUid); if (entity && name) await deps.fields.remove(entity.id, name) },
  }
  return { entityTypes, taxonomies, routes, fieldLayouts }
}

async function syncFields(store: FieldStore, entityId: string, fields: FieldInput[]) {
  const names = new Set(fields.map((field) => field.name))
  for (const old of await store.listByEntity(entityId)) if (!names.has(old.name)) await store.remove(entityId, old.name)
  for (const field of fields) {
    const old = await store.findByName(entityId, field.name)
    if (old) await store.update(entityId, field.name, field)
    else await store.add(entityId, field)
  }
}
