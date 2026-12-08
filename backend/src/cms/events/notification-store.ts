import type { EventBus } from './event-bus.js'
import { randomUUID } from 'node:crypto'
import { extractSocialTokens } from './social-tokens.js'
import { notificationLabel } from './notification-presentation.js'

export interface Notification { id: string; siteId: string; recipientHandle: string; actorHandle: string | null; kind: string; label: string; entityUid: string | null; documentId: string | null; excerpt: string; readAt: string | null; createdAt: string }
export type NotificationInput = Omit<Notification, 'id' | 'label' | 'readAt' | 'createdAt'>
export interface NotificationStore {
  createMany(items: NotificationInput[]): Promise<Notification[]>
  listForRecipient(siteId: string, handle: string, opts?: { unreadOnly?: boolean; limit?: number }): Promise<Notification[]>
  markRead(siteId: string, handle: string, id?: string): Promise<number>
  markAllRead(siteId: string, userId?: string): Promise<number>
  listForSite(siteId: string, limit?: number): Promise<Notification[]>
}
export function createMemoryNotificationStore(): NotificationStore {
  const rows: Notification[] = []
  return {
    createMany: async (items) => { const created = items.map((item) => ({ ...item, label: notificationLabel(item.kind), id: randomUUID(), readAt: null, createdAt: new Date().toISOString() })); rows.push(...created); return created },
    listForRecipient: async (siteId, handle, opts = {}) => rows.filter((n) => n.siteId === siteId && n.recipientHandle === handle && (!opts.unreadOnly || !n.readAt)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, Math.min(10000, opts.limit ?? 50)),
    markRead: async (siteId, handle, id) => { let count = 0; for (const row of rows) if (row.siteId === siteId && row.recipientHandle === handle && !row.readAt && (!id || row.id === id)) { row.readAt = new Date().toISOString(); count++ } return count },
    markAllRead: async (siteId, userId) => { let count = 0; for (const row of rows) if (row.siteId === siteId && (!userId || row.recipientHandle === userId) && !row.readAt) { row.readAt = new Date().toISOString(); count++ } return count },
    listForSite: async (siteId, limit = 50) => rows.filter((row) => row.siteId === siteId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, Math.max(1, Math.min(10000, limit))),
  }
}
export function extractMentions(input: unknown): string[] {
  return extractSocialTokens(input, /(?:^|[^a-z0-9_.-])@([a-z0-9_.-]{2,32})(?![a-z0-9_.-])/g)
}
export async function indexMentionNotifications(store: NotificationStore | undefined, events: EventBus | undefined, input: { siteId: string; entityUid: string; documentId: string; content: unknown }): Promise<void> {
  if (!store) return
  const handles = extractMentions(input.content); if (!handles.length) return
  const excerpt = collectText(input.content).slice(0, 280)
  const items = handles.map((recipientHandle) => ({ siteId: input.siteId, recipientHandle, actorHandle: null, kind: 'mention', entityUid: input.entityUid, documentId: input.documentId, excerpt }))
  await store.createMany(items)
  for (const _handle of handles) await events?.emit({ type: 'notification.created', siteId: input.siteId, entityUid: input.entityUid, documentId: input.documentId, payload: { kind: 'mention' } })
}
function collectText(input: unknown): string { const output: string[] = [], visit = (v: unknown, d: number) => { if (d > 6 || output.length > 100) return; if (typeof v === 'string') output.push(v); else if (v && typeof v === 'object') for (const x of Object.values(v as Record<string, unknown>)) visit(x, d + 1) }; visit(input, 0); return output.join(' ').replace(/\s+/g, ' ').trim() }
