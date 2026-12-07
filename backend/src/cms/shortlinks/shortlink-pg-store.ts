import{eq,and,sql}from'drizzle-orm';import{cmsShortlinks}from'../../db/schema-shortlinks.js';import{InMemoryShortlinkStore,type ShortlinkStore,type Shortlink}from'./shortlink-store.js'
export class PgShortlinkStore implements ShortlinkStore{
 constructor(private db:any){}
 async createShortlink(s:Shortlink):Promise<Shortlink>{return(await this.db.insert(cmsShortlinks).values(s).returning())[0]}
 async listShortlinks(s:string):Promise<Shortlink[]>{return this.db.select().from(cmsShortlinks).where(eq(cmsShortlinks.siteId,s))}
 async resolveAndIncrement(s:string,code:string):Promise<string|null>{const l=(await this.db.update(cmsShortlinks).set({clicks:sql`${cmsShortlinks.clicks}+1`}).where(and(eq(cmsShortlinks.siteId,s),eq(cmsShortlinks.code,code),eq(cmsShortlinks.active,true))).returning())[0];if(!l)return null;const u=new URL(l.targetUrl);if(l.utmSource)u.searchParams.set('utm_source',l.utmSource);if(l.utmCampaign)u.searchParams.set('utm_campaign',l.utmCampaign);return u.href}
 buildQrSvg(v:string){return new InMemoryShortlinkStore().buildQrSvg(v)}
}
