import{randomUUID}from'node:crypto'
export type JobListing={id:string;siteId:string;slug:string;title:string;location?:string|null;remote:boolean;category?:string|null;description:string;status:'draft'|'published'|'closed'}
export type JobApplication={id:string;siteId:string;listingId:string;applicantName:string;applicantEmail:string;resumeUrl?:string|null;coverNote?:string|null;status:'new'|'shortlisted'|'rejected'|'hired'}
export interface JobStore{listListings(siteId:string):Promise<JobListing[]>;upsertListing(l:JobListing):Promise<JobListing>;submitApplication(a:JobApplication):Promise<JobApplication>;listApplications(siteId:string,listingId:string):Promise<JobApplication[]>;updateApplicationStatus(siteId:string,id:string,status:JobApplication['status']):Promise<JobApplication|null>}
export class InMemoryJobStore implements JobStore{
 listings:JobListing[]=[];applications:JobApplication[]=[]
 async listListings(s:string){return this.listings.filter(x=>x.siteId===s)}
 async upsertListing(l:JobListing){this.listings=this.listings.filter(x=>x.siteId!==l.siteId||x.slug!==l.slug);this.listings.push(l);return l}
 async submitApplication(a:JobApplication){if(!this.listings.some(x=>x.siteId===a.siteId&&x.id===a.listingId&&x.status==='published'))throw Error('Job unavailable');const v={...a,id:a.id||randomUUID(),applicantEmail:a.applicantEmail.trim().toLowerCase(),status:'new' as const};this.applications.push(v);return v}
 async listApplications(s:string,id:string){return this.applications.filter(x=>x.siteId===s&&x.listingId===id)}
 async updateApplicationStatus(s:string,id:string,status:JobApplication['status']){const a=this.applications.find(x=>x.siteId===s&&x.id===id);if(a)a.status=status;return a??null}
}
