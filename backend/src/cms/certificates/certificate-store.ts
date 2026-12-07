import{randomUUID}from'node:crypto'
export type Certificate={id:string;siteId:string;code:string;recipientName:string;recipientEmail:string;courseOrTitle:string;issuedAt:Date;revoked:boolean}
export interface CertificateStore{issueCertificate(c:Certificate):Promise<Certificate>;listCertificates(siteId:string):Promise<Certificate[]>;verifyByCode(code:string):Promise<Certificate|null>;revokeCertificate(siteId:string,id:string):Promise<Certificate|null>}
export class InMemoryCertificateStore implements CertificateStore{
 certificates:Certificate[]=[]
 async issueCertificate(c:Certificate){const x={...c,id:c.id||randomUUID(),code:c.code||randomUUID(),issuedAt:c.issuedAt||new Date(),revoked:false};this.certificates.push(x);return x}
 async listCertificates(s:string){return this.certificates.filter(x=>x.siteId===s)}
 async verifyByCode(code:string){const c=this.certificates.find(x=>x.code===code&&!x.revoked);return c??null}
 async revokeCertificate(s:string,id:string){const c=this.certificates.find(x=>x.siteId===s&&x.id===id);if(c)c.revoked=true;return c??null}
}
