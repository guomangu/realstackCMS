import type { GlossaryTerm, KnowledgeStore } from './knowledge-store.js'
export type KnowledgeTreeNode = GlossaryTerm & { children: KnowledgeTreeNode[] }
export function buildKnowledgeTree(terms: GlossaryTerm[]): KnowledgeTreeNode[] {
  const nodes = new Map(terms.map((term) => [term.id, { ...term, children: [] as KnowledgeTreeNode[] }]))
  const roots: KnowledgeTreeNode[] = []
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined
    if (parent && parent.id !== node.id) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}
export function createKnowledgeService(store: KnowledgeStore) {
  return {
    tree: async (siteId: string) => buildKnowledgeTree(await store.listGlossary(siteId)),
    search: (siteId: string, query: string, limit?: number) => store.searchKnowledge(siteId, query, limit),
  }
}
