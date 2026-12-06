import type { CanvasValue } from './canvas.types.js'
export const pathValue = (source: unknown, path = ''): unknown => path.split('.').filter(Boolean).reduce((v: unknown, key) => v && typeof v === 'object' ? (v as Record<string, unknown>)[key] : undefined, source)
export function resolveBinding(v: CanvasValue, ctx: { routeEntity?: Record<string, unknown>; routeParams?: Record<string, string> }, item?: Record<string, unknown>): unknown {
  if (!v || typeof v !== 'object') return v
  const b = v as Record<string, unknown>, kind = String(b.type ?? b.source ?? '')
  if (!kind) return v
  if (kind === 'static' || kind === 'fixed') return b.value
  if (kind === 'route_param') return ctx.routeParams?.[String(b.name ?? b.param ?? b.path ?? '')]
  let path = String(b.field ?? b.path ?? '')
  if (path.startsWith('loop_item.')) path = path.slice(10)
  if (path.startsWith('fields.')) path = `data.${path.slice(7)}`
  const source = kind === 'route_entity' ? ctx.routeEntity : item
  let resolved = pathValue(source, path)
  if (resolved === undefined && path.startsWith('data.')) resolved = pathValue((source as Record<string, unknown> | undefined)?.data, path.slice(5))
  if (resolved === undefined) resolved = pathValue(source, path.replace(/^data\./, '').replace(/^fields\./, ''))
  return resolved
}
