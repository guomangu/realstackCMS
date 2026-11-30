import { isRichtextDoc, type RichtextDoc, type RichtextNode } from '../richtext/richtext.types.js'
import type { SduiNode } from './sdui-serializer.js'

/** Convertit un AST Rich-Text en nœud SDUI RichTextBlock (rendu natif, sans WebView). */
export function richtextToSdui(field: string, value: unknown): SduiNode | null {
  if (!isRichtextDoc(value)) return null
  return { type: 'RichTextBlock', props: { field, ast: value as RichtextDoc } }
}

/** Nœuds SDUI pour tous les champs richtext d'un document. */
export function richtextFieldNodes(data: Record<string, unknown> | undefined, fieldTypes: Record<string, string>): SduiNode[] {
  if (!data) return []
  const nodes: SduiNode[] = []
  for (const [field, type] of Object.entries(fieldTypes)) {
    if (type !== 'richtext') continue
    const node = richtextToSdui(field, data[field])
    if (node) nodes.push(node)
  }
  return nodes
}
