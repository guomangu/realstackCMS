import { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../lib/errors.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { EndUserStore } from '../cms/auth/end-user-store.js'
import { verifyEndUserJwt } from '../cms/auth/end-user-jwt.js'
import type { EventBus } from '../cms/events/event-bus.js'
import type { NotificationStore } from '../cms/events/notification-store.js'

export interface NotificationRouteDeps { sites: SiteStore; store: NotificationStore; endUsers: EndUserStore; endUserSecret: string; events: EventBus }
export function createCmsNotificationsRouter(deps: NotificationRouteDeps): Hono {
  const router = new Hono()
  const resolve = async (c: { req: { param: (key: string) => string; query: (key: string) => string | undefined; header: (key: string) => string | undefined } }, siteId: string) => {
    const token = c.req.header('authorization')?.replace(/^Bearer\s+/i, '') ?? '', claims = verifyEndUserJwt(token, deps.endUserSecret, siteId)
    const user = claims ? (await deps.endUsers.listUsers(siteId)).find((item) => item.id === claims.sub) : null
    const handle = (user ? user.username || user.email.split('@')[0] : c.req.query('handle')?.trim())?.toLowerCase()
    if (!handle || handle.length < 2 || handle.length > 128) throw new ApiError(400, 'HANDLE_REQUIRED', 'Handle requis.')
    return handle
  }
  const siteOf = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site }
  router.get('/api/v1/public/:siteSlug/notifications', async (c) => {
    const site = await siteOf(c.req.param('siteSlug')), handle = await resolve(c, site.id), requested = Number(c.req.query('limit') ?? 50), limit = Math.max(1, Math.min(200, Math.trunc(Number.isFinite(requested) ? requested : 50)))
    const items = await deps.store.listForRecipient(site.id, handle, { limit }), unreadCount = (await deps.store.listForRecipient(site.id, handle, { unreadOnly: true, limit: 200 })).length
    return c.json({ items, unreadCount })
  })
  router.post('/api/v1/public/:siteSlug/notifications/read', async (c) => {
    const site = await siteOf(c.req.param('siteSlug')), handle = await resolve(c, site.id), body = z.object({ id: z.string().optional() }).parse(await c.req.json().catch(() => ({})))
    return c.json({ updated: await deps.store.markRead(site.id, handle, body.id) })
  })
  return router
}
