import{eq,and,sql}from'drizzle-orm';import{createHash,randomUUID}from'node:crypto';import{cmsEsignDocuments,cmsEsignSigners,cmsEsignAuditEvents}from'../../db/schema-esign.js';import type{EsignStore,EsignDocument,EsignSigner,EsignAuditEvent}from'./esign-store.js'
const hash=(v:string)=>createHash('sha256').update(v).digest('hex')
export class PgEsignStore implements EsignStore{
 constructor(private db:any){}
 private async event(s:string,d:string,t:string,detail:Record<string,unknown>){await this.db.insert(cmsEsignAuditEvents).values({siteId:s,documentId:d,eventType:t,detail})}
 async createDocument(s:string,title:string,text:string):Promise<EsignDocument>{const d=(await this.db.insert(cmsEsignDocuments).values({siteId:s,title,documentText:text,documentHash:hash(text)}).returning())[0];await this.event(s,d.id,'created',{documentHash:d.documentHash});return d}
 async addSigner(s:string,d:string,email:string):Promise<EsignSigner>{const x=(await this.db.insert(cmsEsignSigners).values({siteId:s,documentId:d,email,signerToken:randomUUID()}).returning())[0];await this.event(s,d,'signer_added',{email});return x}
 async signByToken(token:string,signature:string):Promise<EsignSigner|null>{const x=(await this.db.update(cmsEsignSigners).set({signedAt:new Date(),signatureHash:hash(signature)}).where(and(eq(cmsEsignSigners.signerToken,token),sql`${cmsEsignSigners.signedAt} IS NULL`)).returning())[0];if(x)await this.event(x.siteId,x.documentId,'signed',{signerId:x.id,signatureHash:x.signatureHash});return x??null}
 async listAuditEvents(s:string,d:string):Promise<EsignAuditEvent[]>{return this.db.select().from(cmsEsignAuditEvents).where(and(eq(cmsEsignAuditEvents.siteId,s),eq(cmsEsignAuditEvents.documentId,d)))}
}
