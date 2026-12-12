import { createHash } from 'node:crypto'
import type { DocumentEnvelope, DocumentPage } from '../documents/document.types.js'
import type { ResolvedCanvasNode } from '../canvas/canvas.types.js'
import type { Page } from './page-repo.js'

const documentRevision = (value: Record<string, unknown> | null | undefined) => value ? [value.id, value.documentId, value.version, value.updatedAt, value.publishedAt] : null

function canvasDocumentRevisions(nodes: ResolvedCanvasNode[] = []): unknown[] {
  return nodes.flatMap((node) => [
    ...(node.loopItems ?? []).map(documentRevision),
    ...canvasDocumentRevisions(Object.values(node.slots ?? {}).flat()),
  ])
}

export function createPageRenderEtag(input: {
  site: string
  path: string
  page: Page | null
  entity: DocumentEnvelope | null
  viewsData: Record<string, DocumentPage>
  tree?: ResolvedCanvasNode[]
}): string {
  const { site, path, page, entity, viewsData, tree } = input
  const body = {
    site, path, page: page ? [page.id, page.version] : null,
    entity: documentRevision(entity as unknown as Record<string, unknown> | null),
    views: Object.entries(viewsData).map(([uid, data]) => [uid, data.total, data.items.map((item) => documentRevision(item as unknown as Record<string, unknown>))]),
    canvas: canvasDocumentRevisions(tree),
  }
  return `"${createHash('sha1').update(JSON.stringify(body)).digest('hex')}"`
}
