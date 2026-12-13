import type { CanvasNode, ResolvedCanvasNode } from './canvas.types.js'
import { resolveBinding } from './canvas-binding.js'
export interface CanvasContext { entity?: Record<string, unknown>; currentDocId?: string; routeParams?: Record<string, string>; query?: (props: Record<string, unknown>, context: CanvasContext) => Promise<Record<string, unknown>[]>; routeEntity?: Record<string, unknown> }
export async function evaluateCanvasTree(tree: CanvasNode[], ctx: CanvasContext): Promise<ResolvedCanvasNode[]> {
  const evaluate = async (node: CanvasNode, item?: Record<string, unknown>): Promise<ResolvedCanvasNode> => {
    const component = node.component ?? node.componentId ?? node.type ?? 'unknown'
    const props = Object.fromEntries(Object.entries(node.props ?? {}).map(([k, v]) => [k, resolveBinding(v, ctx, item)]))
    let slots: Record<string, ResolvedCanvasNode[]> = {}, loopItems: Record<string, unknown>[] | undefined
    if ((component === 'core.visual_query' || component === 'VisualQueryList') && ctx.query) {
      loopItems = await ctx.query(props, ctx); const template = node.slots?.itemTemplate ?? []
      const groups = await Promise.all(loopItems.slice(0, Number(props.limit ?? 20)).map((doc) => Promise.all(template.map((n) => evaluate(n, doc)))))
      slots = { items: groups.flat() }
    } else for (const [k, children] of Object.entries(node.slots ?? {})) slots[k] = component === 'ui.community_timeline' && k === 'itemTemplate'
      ? children as ResolvedCanvasNode[] : await Promise.all(children.map((n) => evaluate(n, item)))
    const children = slots.items ?? slots.children ?? Object.values(slots).flat(), id = node.id ?? node.uuid
    const resolvedProps = (component === 'core.visual_query' || component === 'VisualQueryList') ? { ...props, ...(Array.isArray(props.exposedFilters) ? { exposedFilters: props.exposedFilters } : {}), ...(typeof props.sort === 'string' ? { sort: props.sort } : {}) } : props
    return { ...(id ? { id, uuid: id } : {}), type: component, component, componentId: component, props, resolvedProps, slots, children, ...(loopItems ? { loopItems } : {}) }
  }
  return Promise.all(tree.map((n) => evaluate(n)))
}
