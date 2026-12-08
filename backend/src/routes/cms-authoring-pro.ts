import { Hono } from 'hono'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { CmsDocumentsDeps } from './cms-documents.js'
import type { NotificationStore } from '../cms/events/notification-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

const Bulk = z.object({ action: z.enum(['publish', 'unpublish', 'exportCsv']), ids: z.array(z.string().min(1)).min(1).max(500) })
export function resolveCmsShareSecret(configured?: string, authSecret?: string) {
  if (configured) return configured
  return authSecret ? createHmac('sha256', authSecret).update('realstackcms:cms-share-token:v1').digest('hex') : ''
}
export function createCmsAuthoringProRouter(d: CmsDocumentsDeps & { notifications?: NotificationStore; shareSecret: string; authorizer?: Authorizer }): Hono {
  const r = new Hono(), auth = d.authorizer ?? allowAllAuthorizer
  const secret = () => { if (!d.shareSecret) throw new ApiError(503, 'SHARE_TOKEN_UNAVAILABLE', 'Share tokens unavailable.'); return d.shareSecret }
  const site = async (slug: string) => { const s = await d.sites.findBySlug(slug); if (!s) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return s }
  const tokenFor = (data: string) => `${Buffer.from(data).toString('base64url')}.${createHmac('sha256', secret()).update(data).digest('base64url')}`
  const verify = (token: string) => { const [encoded, sig] = token.split('.'); if (!encoded || !sig) return null; const data = Buffer.from(encoded, 'base64url').toString(); const expected = createHmac('sha256', secret()).update(data).digest(); try { if (!timingSafeEqual(Buffer.from(sig, 'base64url'), expected)) return null } catch { return null }; const payload = JSON.parse(data); return payload.exp > Date.now() ? payload as { siteId: string; entityUid: string; id: string; exp: number } : null }
  r.post('/api/v1/cms/:siteSlug/:entityUid/documents/:id/share-token', async c => { await auth.authorize(c, 'documents:write'); const s = await site(c.req.param('siteSlug')); const body = z.object({ expiresInSec: z.number().int().min(60).max(604800).default(3600) }).parse(await c.req.json().catch(() => ({}))); return c.json({ token: tokenFor(JSON.stringify({ siteId: s.id, entityUid: c.req.param('entityUid'), id: c.req.param('id'), exp: Date.now() + body.expiresInSec * 1000 })) }) })
  r.post('/api/v1/cms/:siteSlug/:entityUid/bulk', async c => { const actor = await auth.authorize(c, 'documents:write'); const s = await site(c.req.param('siteSlug')), { action, ids } = Bulk.parse(await c.req.json()), docs = d.service.documents(s.id, c.req.param('entityUid')), unique = [...new Set(ids)]; if (action === 'exportCsv') { const rows = await Promise.all(unique.map(id => docs.findOne(id, { status: 'all' }))); const csv = ['id,data', ...rows.filter(Boolean).map(row => `"${row!.id}","${JSON.stringify(row!.data).replaceAll('"', '""')}"`)].join('\n'); return c.body(csv, 200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="documents.csv"' }) }; const items = await Promise.all(unique.map(id => action === 'publish' ? docs.publish(id, {}, actor) : docs.unpublish(id, actor))); return c.json({ items, total: items.length }) })
  r.get('/api/v1/render/:siteSlug/preview/:token', async c => { const s = await site(c.req.param('siteSlug')), token = verify(c.req.param('token')); if (!token || token.siteId !== s.id) throw new ApiError(404, 'PREVIEW_NOT_FOUND', 'Preview introuvable.'); const doc = await d.service.documents(s.id, token.entityUid).findOne(token.id, { status: 'all' }); if (!doc) throw new ApiError(404, 'PREVIEW_NOT_FOUND', 'Preview introuvable.'); c.header('X-Robots-Tag', 'noindex, nofollow'); if (c.req.header('accept')?.includes('text/html')) return c.html(`<pre>${JSON.stringify(doc).replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre>`); return c.json({ document: doc, preview: true }) })
  r.get('/api/v1/admin/sites/:siteSlug/notifications', async c => { const actor = await auth.authorize(c, 'site:read'); const s = await site(c.req.param('siteSlug')); if (!d.notifications) throw new ApiError(503, 'NOTIFICATIONS_UNAVAILABLE', 'Notifications unavailable.'); const n=Number(c.req.query('limit')??50),limit=Math.max(1,Math.min(200,Math.trunc(Number.isFinite(n)?n:50))); return c.json({ items: await d.notifications.listForRecipient(s.id, actor.id, { limit }) }) })
  r.patch('/api/v1/admin/sites/:siteSlug/notifications/:id', async c => { const actor = await auth.authorize(c, 'site:write'); const s = await site(c.req.param('siteSlug')); if (!d.notifications) throw new ApiError(503, 'NOTIFICATIONS_UNAVAILABLE', 'Notifications unavailable.'); return c.json({ updated: await d.notifications.markRead(s.id, actor.id, c.req.param('id')) }) })
  r.post('/api/v1/admin/sites/:siteSlug/notifications/read-all', async c => { const actor = await auth.authorize(c, 'site:write'); const s = await site(c.req.param('siteSlug')); if (!d.notifications) throw new ApiError(503, 'NOTIFICATIONS_UNAVAILABLE', 'Notifications unavailable.'); return c.json({ updated: await d.notifications.markAllRead(s.id, actor.id) }) })
  return r
}
