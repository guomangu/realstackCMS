import{eq,and}from'drizzle-orm';import{cmsJobListings,cmsJobApplications}from'../../db/schema-jobs.js';import type{JobStore,JobListing,JobApplication}from'./job-store.js'
export class PgJobStore implements JobStore{
 constructor(private db:any){}
 async listListings(s:string):Promise<JobListing[]>{return this.db.select().from(cmsJobListings).where(eq(cmsJobListings.siteId,s))}
 async upsertListing(l:JobListing):Promise<JobListing>{const x=await this.db.select().from(cmsJobListings).where(and(eq(cmsJobListings.siteId,l.siteId),eq(cmsJobListings.slug,l.slug)));if(x[0])return(await this.db.update(cmsJobListings).set(l).where(eq(cmsJobListings.id,x[0].id)).returning())[0];return(await this.db.insert(cmsJobListings).values(l).returning())[0]}
 async submitApplication(a:JobApplication):Promise<JobApplication>{const l=(await this.db.select().from(cmsJobListings).where(and(eq(cmsJobListings.siteId,a.siteId),eq(cmsJobListings.id,a.listingId),eq(cmsJobListings.status,'published'))))[0];if(!l)throw Error('Job unavailable');return(await this.db.insert(cmsJobApplications).values({...a,applicantEmail:a.applicantEmail.trim().toLowerCase()}).returning())[0]}
 async listApplications(s:string,id:string):Promise<JobApplication[]>{return this.db.select().from(cmsJobApplications).where(and(eq(cmsJobApplications.siteId,s),eq(cmsJobApplications.listingId,id)))}
 async updateApplicationStatus(s:string,id:string,status:JobApplication['status']):Promise<JobApplication|null>{return(await this.db.update(cmsJobApplications).set({status}).where(and(eq(cmsJobApplications.siteId,s),eq(cmsJobApplications.id,id))).returning())[0]??null}
}
