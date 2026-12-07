import{createHash,randomUUID}from'node:crypto'
export type EsignDocument={id:string;siteId:string;title:string;documentText:string;documentHash:string}
export type EsignSigner={id:string;siteId:string;documentId:string;email:string;signerToken:string;signedAt?:Date|null;signatureHash?:string|null}
export type EsignAuditEvent={id:string;siteId:string;documentId:string;eventType:string;detail:Record<string,unknown>}
export interface EsignStore{createDocument(siteId:string,title:string,text:string):Promise<EsignDocument>;addSigner(siteId:string,documentId:string,email:string):Promise<EsignSigner>;signByToken(token:string,signature:string):Promise<EsignSigner|null>;listAuditEvents(siteId:string,documentId:string):Promise<EsignAuditEvent[]>}
const hash=(v:string)=>createHash('sha256').update(v).digest('hex')
export class InMemoryEsignStore implements EsignStore{
 documents:EsignDocument[]=[];signers:EsignSigner[]=[];events:EsignAuditEvent[]=[]
 async createDocument(siteId:string,title:string,text:string){const d={id:randomUUID(),siteId,title,documentText:text,documentHash:hash(text)};this.documents.push(d);this.event(siteId,d.id,'created',{documentHash:d.documentHash});return d}
 async addSigner(siteId:string,documentId:string,email:string){if(!this.documents.some(d=>d.siteId===siteId&&d.id===documentId))throw Error('Document not found');const s={id:randomUUID(),siteId,documentId,email,signerToken:randomUUID()};this.signers.push(s);this.event(siteId,documentId,'signer_added',{email});return s}
 async signByToken(token:string,signature:string){const s=this.signers.find(x=>x.signerToken===token);if(!s||s.signedAt)return null;s.signedAt=new Date();s.signatureHash=hash(signature);this.event(s.siteId,s.documentId,'signed',{signerId:s.id,signatureHash:s.signatureHash});return s}
 private event(siteId:string,documentId:string,eventType:string,detail:Record<string,unknown>){this.events.push({id:randomUUID(),siteId,documentId,eventType,detail})}
 async listAuditEvents(s:string,id:string){return this.events.filter(e=>e.siteId===s&&e.documentId===id)}
}
