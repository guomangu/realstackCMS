import{eq,and,lt,sql}from'drizzle-orm';import{createHash,timingSafeEqual}from'node:crypto';import{cmsVaultLinks}from'../../db/schema-vault.js';import type{VaultStore,VaultLink,NewVaultLink}from'./vault-store.js'
const digest=(s:string)=>createHash('sha256').update(s).digest('hex'),safe=(x:any)=>{const{passcodeHash,...r}=x;return r}
export class PgVaultStore implements VaultStore{
 constructor(private db:any){}
 async createLink(l:NewVaultLink){const {passcode,...rest}=l,row=(await this.db.insert(cmsVaultLinks).values({...rest,passcodeHash:passcode?digest(passcode):null}).returning())[0];return safe(row)}
 async listLinks(s:string):Promise<Omit<VaultLink,'passcodeHash'>[]>{return(await this.db.select().from(cmsVaultLinks).where(eq(cmsVaultLinks.siteId,s))).map(safe)}
 async accessLink(s:string,t:string,passcode=''):Promise<string|null>{const hash=digest(passcode),rows=await this.db.update(cmsVaultLinks).set({downloads:sql`${cmsVaultLinks.downloads}+1`}).where(and(eq(cmsVaultLinks.siteId,s),eq(cmsVaultLinks.token,t),lt(cmsVaultLinks.downloads,cmsVaultLinks.maxDownloads),sql`(${cmsVaultLinks.expiresAt} IS NULL OR ${cmsVaultLinks.expiresAt}>now())`,sql`(${cmsVaultLinks.passcodeHash} IS NULL OR ${cmsVaultLinks.passcodeHash}=${hash})`)).returning({targetUrl:cmsVaultLinks.targetUrl});return rows[0]?.targetUrl??null}
}
