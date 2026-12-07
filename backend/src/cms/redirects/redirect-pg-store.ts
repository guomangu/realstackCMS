import{eq,and}from'drizzle-orm';import{cmsRedirects}from'../../db/schema-redirects.js';import{validateRedirectUrl,type RedirectStore,type Redirect}from'./redirect-store.js'
export class PgRedirectStore implements RedirectStore{
 constructor(private db:any){}
 async listRedirects(s:string):Promise<Redirect[]>{return this.db.select().from(cmsRedirects).where(eq(cmsRedirects.siteId,s))}
 async upsertRedirect(r:Redirect):Promise<Redirect>{validateRedirectUrl(r.targetUrl);const x=await this.db.select().from(cmsRedirects).where(and(eq(cmsRedirects.siteId,r.siteId),eq(cmsRedirects.sourcePath,r.sourcePath)));if(x[0])return(await this.db.update(cmsRedirects).set(r).where(eq(cmsRedirects.id,x[0].id)).returning())[0];return(await this.db.insert(cmsRedirects).values(r).returning())[0]}
 async resolveRedirect(s:string,path:string):Promise<Redirect|null>{return(await this.db.select().from(cmsRedirects).where(and(eq(cmsRedirects.siteId,s),eq(cmsRedirects.sourcePath,path),eq(cmsRedirects.active,true))))[0]??null}
 async deleteRedirect(s:string,id:string){return(await this.db.delete(cmsRedirects).where(and(eq(cmsRedirects.siteId,s),eq(cmsRedirects.id,id))).returning()).length>0}
}
