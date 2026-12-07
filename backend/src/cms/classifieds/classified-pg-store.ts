import{eq,and}from'drizzle-orm';import{cmsClassifieds,cmsClassifiedInquiries}from'../../db/schema-classifieds.js';import type{ClassifiedStore,Classified,ClassifiedInquiry}from'./classified-store.js'
export class PgClassifiedStore implements ClassifiedStore{
 constructor(private db:any){}
 async listClassifieds(s:string):Promise<Classified[]>{return this.db.select().from(cmsClassifieds).where(eq(cmsClassifieds.siteId,s))}
 async upsertClassified(c:Classified):Promise<Classified>{const x=await this.db.select().from(cmsClassifieds).where(and(eq(cmsClassifieds.siteId,c.siteId),eq(cmsClassifieds.slug,c.slug)));if(x[0])return(await this.db.update(cmsClassifieds).set(c).where(eq(cmsClassifieds.id,x[0].id)).returning())[0];return(await this.db.insert(cmsClassifieds).values(c).returning())[0]}
 async submitInquiry(i:ClassifiedInquiry):Promise<ClassifiedInquiry>{const c=(await this.db.select().from(cmsClassifieds).where(and(eq(cmsClassifieds.siteId,i.siteId),eq(cmsClassifieds.id,i.classifiedId),eq(cmsClassifieds.status,'published'))))[0];if(!c)throw Error('Listing unavailable');return(await this.db.insert(cmsClassifiedInquiries).values({...i,senderEmail:i.senderEmail.trim().toLowerCase()}).returning())[0]}
 async listInquiries(s:string,id:string):Promise<ClassifiedInquiry[]>{return this.db.select().from(cmsClassifiedInquiries).where(and(eq(cmsClassifiedInquiries.siteId,s),eq(cmsClassifiedInquiries.classifiedId,id)))}
}
