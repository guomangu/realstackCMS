export type WikiNode = { [key: string]: unknown; docs: Record<string, unknown>[]; children: WikiNode[] }

export function buildWikiTree(sections: Record<string, unknown>[], docs: Record<string, unknown>[]): WikiNode[] {
  const nodes = new Map<string, WikiNode>()
  for (const section of sections) {
    const key = String(section.uid ?? section.id ?? section.slug ?? '')
    if (key) nodes.set(key, { ...section, docs: Array.isArray(section.items) ? section.items as Record<string, unknown>[] : [], children: [] })
  }
  const roots: WikiNode[] = []
  for (const [key, node] of nodes) {
    const parentKey = String(node.parentUid ?? node.parentId ?? node.parent ?? '')
    const parent = nodes.get(parentKey)
    if (parent && parent !== node) parent.children.push(node)
    else roots.push(node)
  }
  const general: WikiNode = { uid: 'general', slug: 'general', title: 'General', docs: [], children: [] }
  for (const doc of docs) {
    const taxonomy = doc.sectionUid ?? doc.taxonomyUid ?? (doc.taxonomy as Record<string, unknown> | undefined)?.uid ?? doc.section
    const section = nodes.get(String(taxonomy ?? ''))
    if (section) section.docs.push(doc)
    else general.docs.push(doc)
  }
  if (general.docs.length) roots.push(general)
  return roots
}

export function applyOptimisticReaction<T extends Record<string, unknown>>(docData: T, type = 'like', delta = 1): T {
  const reactions = docData.reactions && typeof docData.reactions === 'object' ? docData.reactions as Record<string, number> : {}
  const count = (value: unknown) => Math.max(0, (Number(value) || 0) + delta)
  return { ...docData, likes: type === 'like' ? count(docData.likes) : docData.likes, reactions: { ...reactions, [type]: count(reactions[type]) } } as T
}
