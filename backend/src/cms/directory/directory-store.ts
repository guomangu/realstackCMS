import{randomUUID}from'node:crypto'
export type DirectoryEntry={id:string;siteId:string;slug:string;name:string;category?:string|null;websiteUrl?:string|null;verified:boolean;avgRatingX10:number}
export type Review={id:string;siteId:string;entryId:string;authorName:string;rating:number;comment?:string|null;status:'pending'|'approved'}
export interface DirectoryStore{listEntries(siteId:string):Promise<DirectoryEntry[]>;upsertEntry(e:DirectoryEntry):Promise<DirectoryEntry>;submitReview(r:Review):Promise<Review>;approveReview(siteId:string,id:string):Promise<Review|null>;listReviews(siteId:string,entryId:string):Promise<Review[]>}
export class InMemoryDirectoryStore implements DirectoryStore{
 entries:DirectoryEntry[]=[];reviews:Review[]=[]
 async listEntries(s:string){return this.entries.filter(x=>x.siteId===s)}
 async upsertEntry(e:DirectoryEntry){const x={...e,id:e.id||randomUUID()};this.entries=this.entries.filter(a=>a.siteId!==x.siteId||a.slug!==x.slug);this.entries.push(x);return x}
 async submitReview(r:Review){if(r.rating<1||r.rating>5)throw Error('Rating must be 1..5');const x={...r,id:r.id||randomUUID(),status:'pending' as const};this.reviews.push(x);return x}
 async approveReview(s:string,id:string){const r=this.reviews.find(x=>x.siteId===s&&x.id===id);if(!r)return null;r.status='approved';const approved=this.reviews.filter(x=>x.siteId===s&&x.entryId===r.entryId&&x.status==='approved'),e=this.entries.find(x=>x.siteId===s&&x.id===r.entryId);if(e)e.avgRatingX10=Math.round(approved.reduce((n,x)=>n+x.rating,0)*10/approved.length);return r}
 async listReviews(s:string,id:string){return this.reviews.filter(x=>x.siteId===s&&x.entryId===id)}
}
