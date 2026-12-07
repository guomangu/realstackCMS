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

export function normalizePublicSearchResults(payload: unknown): Record<string, unknown>[] {
  const data = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {}
  const nested = data.data && typeof data.data === 'object' ? data.data as Record<string, unknown> : {}
  const hits = data.hits && typeof data.hits === 'object' ? data.hits as Record<string, unknown> : {}
  const hitRows = Array.isArray(data.hits) ? data.hits : hits.hits
  const rows = Array.isArray(payload) ? payload : [data.results, data.items, data.matches, hitRows, nested.results, nested.items].find(Array.isArray) ?? []
  return rows.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object').map((row) => {
    const item = row as Record<string, unknown>
    return item._source && typeof item._source === 'object' ? { ...item._source as Record<string, unknown>, id: item.id ?? (item._source as Record<string, unknown>).id } : item
  })
}

export type NormalizedComment = { id: string; author: string; body: string; likes: number; createdAt: string }
export function normalizeCommentThread(postSlug: string, comments: Record<string, unknown>[]): NormalizedComment[] {
  return comments.filter((comment) => String(comment.postSlug ?? (comment.post as Record<string, unknown> | undefined)?.slug ?? '') === postSlug)
    .map((comment) => {
      const author = comment.author && typeof comment.author === 'object' ? comment.author as Record<string, unknown> : {}
      return {
        id: String(comment.id ?? comment._id ?? ''),
        author: String(author.name ?? author.username ?? comment.authorName ?? comment.author ?? 'Unknown'),
        body: String(comment.body ?? comment.content ?? ''),
        likes: Math.max(0, Number(comment.likes ?? comment.reactions ?? 0) || 0),
        createdAt: String(comment.createdAt ?? ''),
      }
    }).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
}

export type SubmissionSummary = { id: string; formUid: string; moderationStatus: string; previewText: string; createdAt: string }
export function serializeSubmissionSummary(sub: Record<string, unknown>): SubmissionSummary {
  const form = sub.form && typeof sub.form === 'object' ? sub.form as Record<string, unknown> : {}
  const preview = sub.previewText ?? sub.preview ?? sub.content ?? sub.text ?? ''
  return { id: String(sub.id ?? sub._id ?? ''), formUid: String(sub.formUid ?? form.uid ?? ''), moderationStatus: String(sub.moderationStatus ?? sub.status ?? 'pending'), previewText: typeof preview === 'string' ? preview : JSON.stringify(preview), createdAt: String(sub.createdAt ?? sub.created_at ?? '') }
}
