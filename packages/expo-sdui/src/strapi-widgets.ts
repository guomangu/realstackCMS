export function safeWidgetProps(type: string, props: Record<string, unknown>) {
  const safe = { ...props }
  if (type.toLowerCase() === 'password' || type.toLowerCase() === 'passwordfield') safe.value = '••••••••'
  const focal = safe.focalPoint as { x?: number; y?: number } | undefined
  if (typeof safe.url === 'string' && focal) {
    const separator = safe.url.includes('?') ? '&' : '?'
    safe.url += `${separator}focal=${focal.x ?? 0.5},${focal.y ?? 0.5}`
  }
  return safe
}
export interface RichTextLeaf { text: string; bold?: boolean; italic?: boolean; code?: boolean; url?: string }
export function blockNodes(value: unknown): { type: string; props: Record<string, unknown> }[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object').map((item) => ({
    type: typeof item.type === 'string' ? item.type : typeof item.component === 'string' ? item.component : 'ComponentBlock',
    props: (item.props && typeof item.props === 'object' ? item.props : item) as Record<string, unknown>,
  }))
}
export function richTextLeaves(value: unknown): RichTextLeaf[] {
  if (!Array.isArray(value)) return typeof value === 'string' ? [{ text: value }] : []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const leaf = item as Record<string, unknown>
    const own = typeof leaf.text === 'string' ? [{ text: leaf.text, bold: !!leaf.bold, italic: !!leaf.italic, code: !!leaf.code, url: typeof leaf.url === 'string' ? leaf.url : undefined }] : []
    return [...own, ...richTextLeaves(leaf.children)]
  })
}
