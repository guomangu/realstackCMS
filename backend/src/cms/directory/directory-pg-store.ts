import{eq,and,sql}from'drizzle-orm';import{cmsDirectoryEntries,cmsReviews}from'../../db/schema-directory.js';import type{DirectoryStore,DirectoryEntry,Review}from'./directory-store.js'
export class PgDirectoryStore implements DirectoryStore{
 constructor(private db:any){}
 async listEntries(s:string):Promise<DirectoryEntry[]>{return this.db.select().from(cmsDirectoryEntries).where(eq(cmsDirectoryEntries.siteId,s))}
 async upsertEntry(e:DirectoryEntry):Promise<DirectoryEntry>{const x=await this.db.select().from(cmsDirectoryEntries).where(and(eq(cmsDirectoryEntries.siteId,e.siteId),eq(cmsDirectoryEntries.slug,e.slug)));if(x[0])return(await this.db.update(cmsDirectoryEntries).set(e).where(eq(cmsDirectoryEntries.id,x[0].id)).returning())[0];return(await this.db.insert(cmsDirectoryEntries).values(e).returning())[0]}
 async submitReview(r:Review):Promise<Review>{if(r.rating<1||r.rating>5)throw Error('Rating must be 1..5');return(await this.db.insert(cmsReviews).values(r).returning())[0]}
 async approveReview(s:string,id:string):Promise<Review|null>{return this.db.transaction(async(tx:any)=>{const r=(await tx.update(cmsReviews).set({status:'approved'}).where(and(eq(cmsReviews.siteId,s),eq(cmsReviews.id,id))).returning())[0];if(!r)return null;const rows=await tx.select({avg:sql<number>`round(avg(${cmsReviews.rating})*10)`}).from(cmsReviews).where(and(eq(cmsReviews.siteId,s),eq(cmsReviews.entryId,r.entryId),eq(cmsReviews.status,'approved')));await tx.update(cmsDirectoryEntries).set({avgRatingX10:Number(rows[0]?.avg||0)}).where(eq(cmsDirectoryEntries.id,r.entryId));return r})}
 async listReviews(s:string,id:string):Promise<Review[]>{return this.db.select().from(cmsReviews).where(and(eq(cmsReviews.siteId,s),eq(cmsReviews.entryId,id)))}
}
