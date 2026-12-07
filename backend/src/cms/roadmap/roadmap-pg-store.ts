import{eq,and,sql}from'drizzle-orm';import{cmsRoadmapItems,cmsRoadmapVotes,cmsChangelogEntries}from'../../db/schema-roadmap.js';import type{RoadmapStore,RoadmapItem,ChangelogEntry}from'./roadmap-store.js'
export class PgRoadmapStore implements RoadmapStore{
 constructor(private db:any){}
 async listItems(s:string):Promise<RoadmapItem[]>{return this.db.select().from(cmsRoadmapItems).where(eq(cmsRoadmapItems.siteId,s))}
 async upsertItem(i:RoadmapItem):Promise<RoadmapItem>{if(i.id){const x=await this.db.select().from(cmsRoadmapItems).where(eq(cmsRoadmapItems.id,i.id));if(x[0])return(await this.db.update(cmsRoadmapItems).set(i).where(eq(cmsRoadmapItems.id,i.id)).returning())[0]}return(await this.db.insert(cmsRoadmapItems).values(i).returning())[0]}
 async voteItem(s:string,id:string,voterHash:string):Promise<RoadmapItem>{return this.db.transaction(async(tx:any)=>{await tx.insert(cmsRoadmapVotes).values({siteId:s,itemId:id,voterHash});return(await tx.update(cmsRoadmapItems).set({votesCount:sql`${cmsRoadmapItems.votesCount}+1`}).where(and(eq(cmsRoadmapItems.siteId,s),eq(cmsRoadmapItems.id,id))).returning())[0]})}
 async listChangelog(s:string):Promise<ChangelogEntry[]>{return this.db.select().from(cmsChangelogEntries).where(eq(cmsChangelogEntries.siteId,s))}
 async createChangelog(e:ChangelogEntry):Promise<ChangelogEntry>{return(await this.db.insert(cmsChangelogEntries).values(e).returning())[0]}
}
