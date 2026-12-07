import { Hono } from 'hono'
import { z } from 'zod'
import type { AnalyticsRange, AnalyticsStore } from '../cms/analytics/analytics-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'
const Range=z.enum(['24h','7d','30d'])
export function createAnalyticsAdminRouter(d:{analytics:AnalyticsStore;sites:SiteStore;authorizer?:Authorizer}):Hono { const r=new Hono(),auth=d.authorizer??allowAllAuthorizer
 r.get('/api/v1/admin/sites/:siteSlug/analytics/summary',async c=>{ await auth.authorize(c,'sites:read'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); return c.json(await d.analytics.getSummary(s.id,Range.parse(c.req.query('range')||'7d'))) })
 r.get('/api/v1/admin/sites/:siteSlug/analytics/export',async c=>{ await auth.authorize(c,'sites:read'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); const range=Range.parse(c.req.query('range')||'7d') as AnalyticsRange,rows=await d.analytics.exportEvents(s.id,range); if(c.req.query('format')==='csv'){ const keys=['eventType','eventName','path','referrerHost','utmSource','utmMedium','utmCampaign','deviceType','sessionHash']; const csv=[keys.join(','),...rows.map(x=>keys.map(k=>JSON.stringify((x as any)[k]??'')).join(','))].join('\n'); return c.body(csv,200,{ 'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="analytics.csv"' }) } return c.json(rows,200,{ 'Content-Disposition':'attachment; filename="analytics.json"' }) })
 return r }
