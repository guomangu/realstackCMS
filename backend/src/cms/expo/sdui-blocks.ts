import type { SduiNode } from './sdui-serializer.js'

/** Sérialise les champs `blocks`/`component` d'un document en nœuds SDUI ComponentBlock. */
export function dataComponentNodes(data: Record<string, unknown> | undefined): SduiNode[] {
  if (!data) return []
  const nodes: SduiNode[] = []
  for (const [field, value] of Object.entries(data)) {
    if (Array.isArray(value) && value.every((v) => v && typeof v === 'object' && '_type' in v)) {
      for (const block of value as { _type: string }[]) {
        nodes.push({ type: 'ComponentBlock', props: { field, componentUid: block._type, data: block } })
      }
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      nodes.push({ type: 'ComponentBlock', props: { field, componentUid: '', data: value } })
    }
  }
  return nodes
}
