import { BlueprintSchema } from './blueprint.schema.js'
type Obj = Record<string, any>
const key = (v: Obj) => String(v.uid ?? v.slug ?? v.id ?? v.path ?? '')
const fail = (path: string, message: string) => ({ ok: false as const, errors: [`${path}: ${message}`] })
/** Applies a whole patch against a clone; invalid operations never mutate the supplied base. */
export function applyCompactPatch(base: unknown, operations: unknown) {
  const parsed = BlueprintSchema.safeParse(base)
  if (!parsed.success) return fail('base', 'invalid blueprint')
  if (!Array.isArray(operations)) return fail('operations', 'expected array')
  const bp = structuredClone(parsed.data) as Obj
  for (let i = 0; i < operations.length; i++) {
    const op = operations[i] as Obj, path = `operations.${i}`, value = op.value ?? op.entity ?? op.field ?? op.page ?? op.block ?? op.item
    const kind = String(op.kind ?? op.target ?? ''), action = String(op.op ?? '')
    if (kind === 'field') {
      const entity = bp.entityTypes.find((e: Obj) => e.uid === op.entityUid)
      if (!entity) return fail(`${path}.entityUid`, 'unknown entity')
      const ix = entity.fields.findIndex((f: Obj) => f.name === (op.name ?? value?.name))
      if (action === 'remove') { if (ix >= 0) entity.fields.splice(ix, 1) }
      else if (action === 'upsert' && value?.name) ix < 0 ? entity.fields.push(value) : entity.fields.splice(ix, 1, value)
      else return fail(path, 'expected field upsert/remove with name')
      continue
    }
    const config: Record<string, { list: string; id: string }> = { entity: { list: 'entityTypes', id: 'uid' }, page: { list: 'pages', id: 'slug' }, canvas: { list: 'globalRegions', id: 'slug' }, navigation: { list: 'site.navigation', id: 'id' } }
    if (kind === 'canvas_block') {
      const page = bp.pages.find((p: Obj) => p.slug === op.pageSlug)
      if (!page) return fail(`${path}.pageSlug`, 'unknown page')
      page.blocks ??= []; const blocks = page.blocks as Obj[], ix = blocks.findIndex(b => key(b) === String(op.id ?? key(value ?? {})))
      if (action === 'remove') { if (ix >= 0) blocks.splice(ix, 1) } else if (action === 'upsert' && value) ix < 0 ? blocks.push(value) : blocks.splice(ix, 1, value); else return fail(path, 'expected block upsert/remove')
      continue
    }
    const target = config[kind], parts = target?.list.split('.') ?? [], list = parts.reduce((v: any, p) => v?.[p], bp) as Obj[] | undefined
    if (!target || !list) return fail(`${path}.kind`, 'unsupported target')
    const id = String(op.id ?? key(value ?? {})), ix = list.findIndex(v => v[target.id] === id)
    if (action === 'remove') { if (ix >= 0) list.splice(ix, 1) } else if (action === 'upsert' && value?.[target.id]) ix < 0 ? list.push(value) : list.splice(ix, 1, value); else return fail(path, `expected ${kind} upsert/remove`)
  }
  const result = BlueprintSchema.safeParse(bp)
  if (!result.success) return fail('result', result.error.issues.slice(0, 5).map(e => `${e.path.join('.')}: ${e.message}`).join('; '))
  return { ok: true as const, blueprint: result.data, summary: { ops: operations.length, entities: bp.entityTypes.length, pages: bp.pages.length, fields: bp.entityTypes.reduce((n: number, e: Obj) => n + e.fields.length, 0) } }
}
