import { builtinMap } from './builtin-components.js'
import type { CanvasNode, ComponentContract } from './canvas.types.js'
export function validateCanvasTree(tree: CanvasNode[], custom: ComponentContract[] = []): string[] {
  const contracts = new Map([...builtinMap, ...custom.map((c) => [c.uid, c] as const)])
  const errors: string[] = [], seen = new Set<object>(), active = new Set<object>()
  const visit = (nodes: CanvasNode[], depth: number) => {
    if (depth > 12) { errors.push('Maximum canvas depth is 12'); return }
    for (const n of nodes) {
      if (!n || typeof n !== 'object') { errors.push('Invalid node'); continue }
      if (active.has(n)) { errors.push('Canvas cycle detected'); continue }
      const comp = n.component ?? n.componentId ?? n.type ?? '', contract = contracts.get(comp)
      if (!contract) errors.push(`Unknown component: ${comp}`)
      else {
        for (const [key, raw] of Object.entries(n.props ?? {})) {
          const expected = contract.propsSchema?.[key], binding = raw && typeof raw === 'object' && ('type' in raw || 'source' in raw)
          if (!expected) errors.push(`Unknown prop ${key} on ${comp}`)
          else if (!binding && expected === 'string' && typeof raw !== 'string') errors.push(`Prop ${key} must be string`)
          else if (!binding && expected === 'number' && typeof raw !== 'number') errors.push(`Prop ${key} must be number`)
          else if (!binding && expected === 'boolean' && typeof raw !== 'boolean') errors.push(`Prop ${key} must be boolean`)
        }
        for (const [slot, children] of Object.entries(n.slots ?? {})) {
        const rule = (contract.slotsSchema ?? contract.slots ?? {})[slot]
        if (!rule) errors.push(`Unknown slot ${slot} on ${comp}`)
        else for (const child of children) { const childType = child.component ?? child.componentId ?? child.type; if (rule.allowedComponents && !rule.allowedComponents.includes('*') && !rule.allowedComponents.includes(childType ?? '')) errors.push(`Component ${childType} not allowed in ${slot}`) }
        }
      }
      if (seen.has(n)) { errors.push('Canvas node reused'); continue }
      seen.add(n); active.add(n); Object.values(n.slots ?? {}).forEach((children) => visit(children, depth + 1)); active.delete(n)
    }
  }
  visit(tree, 0); return errors
}
