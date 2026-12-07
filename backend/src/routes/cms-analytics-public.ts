import { Hono } from 'hono'
import { z } from 'zod'
import type { AnalyticsStore } from '../cms/analytics/analytics-store.js'
import { sessionHash } from '../cms/analytics/analytics-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { ApiError } from '../lib/errors.js'
const Body = z.object({ type: z.enum(['pageview','event']), path: z.string().max(500), eventName: z.string().max(100).optional(), referrer: z.string().max(500).optional(), utmSource: z.string().optional(), utmMedium: z.string().optional(), utmCampaign: z.string().optional(), deviceType: z.string().optional() })
export function createAnalyticsPublicRouter(deps: { analytics: AnalyticsStore; sites: SiteStore }): Hono {
 const r=new Hono()
 r.post('/api/v1/render/:siteSlug/collect',async c=>{ const site=await deps.sites.findBySlug(c.req.param('siteSlug')); if(!site) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); const b=Body.parse(await c.req.json()); const ip=c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || (c.env as any)?.incoming?.socket?.remoteAddress || 'unknown'; let referrerHost: string|undefined; try { referrerHost=b.referrer?new URL(b.referrer).hostname:undefined } catch {} await deps.analytics.collect({siteId:site.id,eventType:b.type,eventName:b.eventName,path:b.path,referrerHost,utmSource:b.utmSource,utmMedium:b.utmMedium,utmCampaign:b.utmCampaign,deviceType:b.deviceType,sessionHash:sessionHash(ip)}); return c.json({accepted:true},202) })
 r.get('/api/v1/render/:siteSlug/popular-pages',async c=>{ const slug=c.req.param('siteSlug'),site=await deps.sites.findBySlug(slug); if(!site) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); const n=Math.min(20,Math.max(1,Number(c.req.query('limit')||5)||5)); return c.json({siteSlug:site.slug,items:await deps.analytics.getPublicTopPages(site.id,n)}) })
 return r
}
