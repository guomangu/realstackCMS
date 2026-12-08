import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { AnalyticsRange, AnalyticsStore } from '../cms/analytics/analytics-store.js'
import type { AnalyticsFunnel, AnalyticsFunnelStore } from '../cms/analytics/analytics-funnel-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'
import { computeConversionFunnel } from '../cms/analytics/analytics-funnel-service.js'
const Range=z.enum(['24h','7d','30d'])
const funnelInput=z.object({name:z.string().trim().min(1),steps:z.array(z.string().trim().min(1)).min(1),range:Range.default('7d')})
const result=async(analytics:AnalyticsStore,siteId:string,funnel:AnalyticsFunnel,range=funnel.range)=>{
 const computed=await computeConversionFunnel(analytics,siteId,range,funnel.steps),counts=computed.funnel.map(step=>step.users)
 return {id:funnel.id,name:funnel.name,steps:funnel.steps.map(step=>step.eventName??step.path??step.id),counts,conversionRate:Math.round((computed.funnel.at(-1)?.conversionRate??0)*100),utm:computed.utm,range}
}
async function funnelResults(analytics:AnalyticsStore,store:AnalyticsFunnelStore|undefined,siteId:string,range?:AnalyticsRange){return store?Promise.all((await store.list(siteId)).map(funnel=>result(analytics,siteId,funnel,range??funnel.range))):[]}
export function createAnalyticsAdminRouter(d:{analytics:AnalyticsStore;analyticsFunnels?:AnalyticsFunnelStore;sites:SiteStore;authorizer?:Authorizer}):Hono { const r=new Hono(),auth=d.authorizer??allowAllAuthorizer
 r.get('/api/v1/admin/sites/:siteSlug/analytics/summary',async c=>{
  await auth.authorize(c,'sites:read'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.')
  const summary=await d.analytics.getSummary(s.id,Range.parse(c.req.query('range')||'7d'))
  return c.json({...summary,views:summary.pageviews,buckets:summary.series.map(x=>({...x,label:x.bucket,views:x.pageviews})),topPages:summary.topPages.map(x=>({...x,label:x.path,count:x.views})),referrers:summary.topReferrers.map(x=>({...x,label:x.host,count:x.views})),campaigns:summary.utmCampaigns.map(x=>({...x,label:x.campaign,count:x.views})),conversions:summary.topEvents.map(x=>({...x,label:x.name,count:x.count})),funnels:await funnelResults(d.analytics,d.analyticsFunnels,s.id)})
 })
 r.get('/api/v1/admin/sites/:siteSlug/analytics/export',async c=>{ await auth.authorize(c,'sites:read'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); const range=Range.parse(c.req.query('range')||'7d') as AnalyticsRange,rows=await d.analytics.exportEvents(s.id,range); if(c.req.query('format')==='csv'){ const keys=['eventType','eventName','path','referrerHost','utmSource','utmMedium','utmCampaign','deviceType','sessionHash']; const csv=[keys.join(','),...rows.map(x=>keys.map(k=>JSON.stringify((x as any)[k]??'')).join(','))].join('\n'); return c.body(csv,200,{ 'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="analytics.csv"' }) } return c.json(rows,200,{ 'Content-Disposition':'attachment; filename="analytics.json"' }) })
 r.get('/api/v1/admin/sites/:siteSlug/analytics/funnels',async c=>{ await auth.authorize(c,'sites:read'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); return c.json({items:await funnelResults(d.analytics,d.analyticsFunnels,s.id,Range.parse(c.req.query('range')||'7d'))}) })
 r.post('/api/v1/admin/sites/:siteSlug/analytics/funnels',async c=>{ await auth.authorize(c,'sites:write'); if(!d.analyticsFunnels) throw new ApiError(501,'FUNNELS_UNAVAILABLE','Funnels indisponibles.'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); const body=funnelInput.parse(await c.req.json()),funnel=await d.analyticsFunnels.save({id:randomUUID(),siteId:s.id,name:body.name,range:body.range,steps:body.steps.map((eventName,index)=>({id:String(index+1),eventName}))}); try { return c.json({siteId:s.id,...await result(d.analytics,s.id,funnel)},201) } catch { throw new ApiError(400,'INVALID_FUNNEL','Les étapes du funnel sont invalides.') } })
 r.get('/api/v1/admin/sites/:siteSlug/analytics/utm',async c=>{ await auth.authorize(c,'sites:read'); const s=await d.sites.findBySlug(c.req.param('siteSlug')); if(!s) throw new ApiError(404,'SITE_NOT_FOUND','Site introuvable.'); const rows=await d.analytics.exportEvents(s.id,Range.parse(c.req.query('range')||'7d')), groups=new Map<string,number>(); for(const x of rows) if(x.utmSource) groups.set(x.utmSource,(groups.get(x.utmSource)||0)+1); return c.json({items:[...groups].map(([source,count])=>({source,count}))}) })
 return r }
