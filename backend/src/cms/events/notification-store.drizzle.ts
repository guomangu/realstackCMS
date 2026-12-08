import { and, desc, eq, isNull } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsNotifications } from '../../db/schema/notifications.js'
import type { Notification, NotificationInput, NotificationStore } from './notification-store.js'
import { notificationLabel } from './notification-presentation.js'

const hydrate = (row: typeof cmsNotifications.$inferSelect): Notification => ({ ...row, label: notificationLabel(row.kind), readAt: row.readAt?.toISOString() ?? null, createdAt: row.createdAt.toISOString() })
export function createDrizzleNotificationStore(): NotificationStore {
  const db = () => getDb()
  return {
    createMany: async (items: NotificationInput[]) => items.length ? (await db().insert(cmsNotifications).values(items).returning()).map(hydrate) : [],
    listForRecipient: async (siteId, handle, opts = {}) => {
      const filters = [eq(cmsNotifications.siteId, siteId), eq(cmsNotifications.recipientHandle, handle)]
      if (opts.unreadOnly) filters.push(isNull(cmsNotifications.readAt))
      return (await db().select().from(cmsNotifications).where(and(...filters)).orderBy(desc(cmsNotifications.createdAt)).limit(Math.max(1, Math.min(10000, opts.limit ?? 50)))).map(hydrate)
    },
    markRead: async (siteId, handle, id) => {
      const filters = [eq(cmsNotifications.siteId, siteId), eq(cmsNotifications.recipientHandle, handle), isNull(cmsNotifications.readAt)]
      if (id) filters.push(eq(cmsNotifications.id, id))
      return (await db().update(cmsNotifications).set({ readAt: new Date() }).where(and(...filters)).returning({ id: cmsNotifications.id })).length
    },
    markAllRead: async (siteId, userId) => {
      const filters = [eq(cmsNotifications.siteId, siteId), isNull(cmsNotifications.readAt)]
      if (userId) filters.push(eq(cmsNotifications.recipientHandle, userId))
      return (await db().update(cmsNotifications).set({ readAt: new Date() }).where(and(...filters)).returning({ id: cmsNotifications.id })).length
    },
    listForSite: async (siteId, limit = 50) => (await db().select().from(cmsNotifications).where(eq(cmsNotifications.siteId, siteId)).orderBy(desc(cmsNotifications.createdAt)).limit(Math.max(1, Math.min(10000, limit)))).map(hydrate),
  }
}
