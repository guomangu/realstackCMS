import{randomUUID}from'node:crypto'
export type Classified={id:string;siteId:string;slug:string;title:string;category?:string|null;priceCents:number;location?:string|null;status:'draft'|'published'|'sold'}
export type ClassifiedInquiry={id:string;siteId:string;classifiedId:string;senderEmail:string;message:string}
export interface ClassifiedStore{listClassifieds(siteId:string):Promise<Classified[]>;upsertClassified(c:Classified):Promise<Classified>;submitInquiry(i:ClassifiedInquiry):Promise<ClassifiedInquiry>;listInquiries(siteId:string,id:string):Promise<ClassifiedInquiry[]>}
export class InMemoryClassifiedStore implements ClassifiedStore{
 listings:Classified[]=[];inquiries:ClassifiedInquiry[]=[]
 async listClassifieds(s:string){return this.listings.filter(x=>x.siteId===s)}
 async upsertClassified(c:Classified){this.listings=this.listings.filter(x=>x.siteId!==c.siteId||x.slug!==c.slug);this.listings.push(c);return c}
 async submitInquiry(i:ClassifiedInquiry){if(!this.listings.some(x=>x.siteId===i.siteId&&x.id===i.classifiedId&&x.status==='published'))throw Error('Listing unavailable');const x={...i,id:i.id||randomUUID(),senderEmail:i.senderEmail.trim().toLowerCase()};this.inquiries.push(x);return x}
 async listInquiries(s:string,id:string){return this.inquiries.filter(x=>x.siteId===s&&x.classifiedId===id)}
}
