export interface DryRunNode { id: string; type: string; [key: string]: any }
export interface DryRunTrace { nodeId: string; type: string; status: 'simulated' | 'skipped' | 'branched'; result?: unknown; next?: string | null }
const resolve = (path: string, context: any) => path.replace(/^{{|}}$/g, '').split('.').reduce((value, key) => value?.[key], context)
function condition(node: DryRunNode, context: any): boolean {
  const c = node.condition ?? node.expression
  if (typeof c === 'boolean') return c
  if (typeof c === 'string') return Boolean(resolve(c, context))
  if (!c || typeof c !== 'object') return false
  const actual = resolve(String(c.path ?? ''), context), expected = c.value
  switch (c.operator ?? 'equals') {
    case 'not_equals': return actual !== expected
    case 'contains': return String(actual ?? '').includes(String(expected ?? ''))
    case 'greater_than': return Number(actual) > Number(expected)
    case 'less_than': return Number(actual) < Number(expected)
    default: return actual === expected
  }
}
export function simulateFlow(flow: { nodes?: DryRunNode[] }, context: Record<string, unknown> = {}) {
  const nodes = flow.nodes ?? [], byId = new Map(nodes.map((node) => [node.id, node])), trace: DryRunTrace[] = []
  let node: DryRunNode | undefined = nodes[0], count = 0
  const visited = new Set<string>()
  while (node && count++ < 200 && !visited.has(node.id)) {
    visited.add(node.id)
    if (node.type === 'condition' || node.type === 'if_else') {
      const value = condition(node, context), next: string | null = String(value ? node.then ?? node.true ?? '' : node.else ?? node.false ?? '') || null
      trace.push({ nodeId: node.id, type: node.type, status: 'branched', result: value, next })
      node = (next ? byId.get(next) : undefined) ?? (node.next ? byId.get(node.next) : undefined); continue
    }
    trace.push({ nodeId: node.id, type: node.type, status: ['http_request', 'write_entity', 'send_email'].includes(node.type) ? 'skipped' : 'simulated', result: node.type === 'trigger' ? { triggered: true } : undefined })
    node = node.next ? byId.get(node.next) : nodes[count]
  }
  return { status: node ? 'stopped' as const : 'completed' as const, trace, visited: [...visited] }
}
