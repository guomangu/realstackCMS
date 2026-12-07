import { createHash } from 'node:crypto'
export type AnalyticsRange = '24h' | '7d' | '30d'
export type AnalyticsEventInput = { siteId: string; eventType: 'pageview' | 'event'; eventName?: string; path: string; referrerHost?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string; deviceType?: string; country?: string; sessionHash: string; meta?: Record<string, unknown>; createdAt?: Date }
export type PublicPopularPage = { path: string; views: number }
export type AnalyticsSummary = { range: AnalyticsRange; pageviews: number; visitors: number; events: number; topPages: {path:string;views:number}[]; topReferrers: {host:string;views:number}[]; utmCampaigns: {campaign:string;source:string;medium:string;views:number}[]; topEvents: {name:string;count:number}[]; series: {bucket:string;pageviews:number;visitors:number}[] }
export const sessionHash = (ip: string, date = new Date()): string => createHash('sha256').update(`${date.toISOString().slice(0,10)}:${ip}`).digest('hex')
export interface AnalyticsStore { collect(event: AnalyticsEventInput): Promise<void>; getSummary(siteId: string, range: AnalyticsRange): Promise<AnalyticsSummary>; getPublicTopPages(siteId: string, limit?: number): Promise<PublicPopularPage[]>; exportEvents(siteId: string, range: AnalyticsRange): Promise<AnalyticsEventInput[]> }
export class InMemoryAnalyticsStore implements AnalyticsStore {
  readonly events: AnalyticsEventInput[] = []
  async collect(event: AnalyticsEventInput) { this.events.push(event) }
  async exportEvents(siteId: string, range: AnalyticsRange) { const hours = range === '24h' ? 24 : range === '7d' ? 168 : 720, since = Date.now() - hours * 3600000; return this.events.filter(e => e.siteId === siteId && (e.createdAt ?? new Date()).getTime() >= since) }
  async getPublicTopPages(siteId: string, limit = 5) { const counts = new Map<string,number>(); for (const e of this.events) if(e.siteId===siteId&&e.eventType==='pageview') counts.set(e.path,(counts.get(e.path)||0)+1); return [...counts].map(([path,views])=>({path,views})).sort((a,b)=>b.views-a.views).slice(0,limit) }
  async getSummary(siteId: string, range: AnalyticsRange): Promise<AnalyticsSummary> {
    const events=await this.exportEvents(siteId,range), pages=events.filter(e=>e.eventType==='pageview'), group=(items:AnalyticsEventInput[], key:(e:AnalyticsEventInput)=>string)=>{const m=new Map<string,number>();for(const e of items){const k=key(e);if(k)m.set(k,(m.get(k)||0)+1)}return m}, top=(m:Map<string,number>)=>[...m].map(([path,views])=>({path,views})).sort((a,b)=>b.views-a.views)
    const campaigns=new Map<string,{campaign:string;source:string;medium:string;views:number}>(), days=new Map<string,{bucket:string;pageviews:number;visitors:Set<string>}>()
    for(const e of pages){const campaign=e.utmCampaign||'';if(campaign){const key=[campaign,e.utmSource||'',e.utmMedium||''].join('\0'), row=campaigns.get(key)||{campaign,source:e.utmSource||'',medium:e.utmMedium||'',views:0};row.views++;campaigns.set(key,row)} const bucket=(e.createdAt??new Date()).toISOString().slice(0,10), row=days.get(bucket)||{bucket,pageviews:0,visitors:new Set<string>()};row.pageviews++;row.visitors.add(e.sessionHash);days.set(bucket,row)}
    const evCounts=group(events.filter(e=>e.eventType==='event'),e=>e.eventName||'')
    return {range,pageviews:pages.length,visitors:new Set(pages.map(e=>e.sessionHash)).size,events:events.filter(e=>e.eventType==='event').length,topPages:top(group(pages,e=>e.path)),topReferrers:[...group(pages,e=>e.referrerHost||'')].map(([host,views])=>({host,views})),utmCampaigns:[...campaigns.values()].sort((a,b)=>b.views-a.views),topEvents:[...evCounts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count),series:[...days.values()].sort((a,b)=>a.bucket.localeCompare(b.bucket)).map(d=>({bucket:d.bucket,pageviews:d.pageviews,visitors:d.visitors.size}))}
  }
}
