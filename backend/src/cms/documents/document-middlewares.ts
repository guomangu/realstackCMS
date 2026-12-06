import type { ActorContext } from './document.types.js'
export type DocumentOperation = 'create' | 'update' | 'delete' | 'publish' | 'unpublish'
export interface DocumentMiddlewareContext { operation: DocumentOperation; siteId: string; entityUid: string; id?: string; actor: ActorContext; input?: unknown }
export type DocumentMiddleware = (context: DocumentMiddlewareContext, next: () => Promise<unknown>) => Promise<unknown>
const middleware: DocumentMiddleware[] = []
export function useDocumentMiddleware(handler: DocumentMiddleware): () => void {
  middleware.push(handler)
  return () => { const index = middleware.indexOf(handler); if (index >= 0) middleware.splice(index, 1) }
}
export function runDocumentMiddleware<T>(context: DocumentMiddlewareContext, action: () => Promise<T>): Promise<T> {
  let next = action as () => Promise<unknown>
  for (const handler of [...middleware].reverse()) { const current = next; next = () => handler(context, current) }
  return next() as Promise<T>
}
