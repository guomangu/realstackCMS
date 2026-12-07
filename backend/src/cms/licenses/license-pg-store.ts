import{eq,and,lt,sql}from'drizzle-orm';import{createHash,randomBytes}from'node:crypto';import{cmsLicenses}from'../../db/schema-licenses.js';import type{LicenseStore,License,SafeLicense}from'./license-store.js'
const hash=(k:string)=>createHash('sha256').update(k).digest('hex'),safe=(x:any):SafeLicense=>{const{keyHash,...r}=x;return r}
export class PgLicenseStore implements LicenseStore{
 constructor(private db:any){}
 async createLicense(siteId:string,name:string,maxActivations:number,expiresAt?:Date){const key=`lic_${randomBytes(24).toString('hex')}`,l=(await this.db.insert(cmsLicenses).values({siteId,name,keyHash:hash(key),maxActivations:Math.max(1,maxActivations),expiresAt}).returning())[0];return{license:safe(l),key}}
 async listLicenses(s:string):Promise<SafeLicense[]>{return(await this.db.select().from(cmsLicenses).where(eq(cmsLicenses.siteId,s))).map(safe)}
 async activateKey(key:string):Promise<SafeLicense|null>{const l=(await this.db.update(cmsLicenses).set({activations:sql`${cmsLicenses.activations}+1`}).where(and(eq(cmsLicenses.keyHash,hash(key)),eq(cmsLicenses.revoked,false),lt(cmsLicenses.activations,cmsLicenses.maxActivations),sql`(${cmsLicenses.expiresAt} IS NULL OR ${cmsLicenses.expiresAt}>now())`)).returning())[0];return l?safe(l):null}
 async verifyKey(key:string):Promise<SafeLicense|null>{const l=(await this.db.select().from(cmsLicenses).where(and(eq(cmsLicenses.keyHash,hash(key)),eq(cmsLicenses.revoked,false),lt(cmsLicenses.activations,cmsLicenses.maxActivations),sql`(${cmsLicenses.expiresAt} IS NULL OR ${cmsLicenses.expiresAt}>now())`)))[0];return l?safe(l):null}
 async revokeLicense(s:string,id:string){return(await this.db.update(cmsLicenses).set({revoked:true}).where(and(eq(cmsLicenses.siteId,s),eq(cmsLicenses.id,id))).returning()).length>0}
}
