import{eq,and}from'drizzle-orm';import{randomUUID}from'node:crypto';import{cmsCertificates}from'../../db/schema-certificates.js';import type{CertificateStore,Certificate}from'./certificate-store.js'
export class PgCertificateStore implements CertificateStore{
 constructor(private db:any){}
 async issueCertificate(c:Certificate):Promise<Certificate>{return(await this.db.insert(cmsCertificates).values({...c,code:c.code||randomUUID()}).returning())[0]}
 async listCertificates(s:string):Promise<Certificate[]>{return this.db.select().from(cmsCertificates).where(eq(cmsCertificates.siteId,s))}
 async verifyByCode(code:string):Promise<Certificate|null>{return(await this.db.select().from(cmsCertificates).where(and(eq(cmsCertificates.code,code),eq(cmsCertificates.revoked,false))))[0]??null}
 async revokeCertificate(s:string,id:string):Promise<Certificate|null>{return(await this.db.update(cmsCertificates).set({revoked:true}).where(and(eq(cmsCertificates.siteId,s),eq(cmsCertificates.id,id))).returning())[0]??null}
}
