import{eq,and,asc}from'drizzle-orm';import{cmsScheduledPosts}from'../../db/schema-scheduler.js';import type{SchedulerStore,ScheduledPost}from'./scheduler-store.js'
export class PgSchedulerStore implements SchedulerStore{
 constructor(private db:any){}
 async listScheduled(s:string):Promise<ScheduledPost[]>{return this.db.select().from(cmsScheduledPosts).where(and(eq(cmsScheduledPosts.siteId,s),eq(cmsScheduledPosts.status,'queued'))).orderBy(asc(cmsScheduledPosts.scheduledFor))}
 async schedulePost(p:ScheduledPost):Promise<ScheduledPost>{return(await this.db.insert(cmsScheduledPosts).values(p).returning())[0]}
 async publishNow(s:string,id:string):Promise<ScheduledPost|null>{return(await this.db.update(cmsScheduledPosts).set({status:'published'}).where(and(eq(cmsScheduledPosts.siteId,s),eq(cmsScheduledPosts.id,id),eq(cmsScheduledPosts.status,'queued'))).returning())[0]??null}
 async cancelPost(s:string,id:string):Promise<ScheduledPost|null>{return(await this.db.update(cmsScheduledPosts).set({status:'cancelled'}).where(and(eq(cmsScheduledPosts.siteId,s),eq(cmsScheduledPosts.id,id),eq(cmsScheduledPosts.status,'queued'))).returning())[0]??null}
}
