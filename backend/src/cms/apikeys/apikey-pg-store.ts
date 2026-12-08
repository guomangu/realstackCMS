import{eq,and,sql}from'drizzle-orm';import{createHash,randomBytes,timingSafeEqual}from'node:crypto';import{cmsApiKeys,cmsUsageRecords}from'../../db/schema-apikeys.js';import type{ApiKeyStore,SafeApiKey}from'./apikey-store.js'
const digest=(s:string)=>createHash('sha256').update(s).digest('hex'),safe=(k:any):SafeApiKey=>{const{keyHash,...rest}=k;return rest}
export class PgApiKeyStore implements ApiKeyStore{
 constructor(private db:any){}
 async createKey(siteId:string,name:string,scopes:string[]){const secret=`rsk_${randomBytes(24).toString('hex')}`,k=(await this.db.insert(cmsApiKeys).values({siteId,name,keyPrefix:secret.slice(0,8),keyHash:digest(secret),scopes}).returning())[0];return{key:safe(k),secret}}
 async listKeys(s:string):Promise<SafeApiKey[]>{return(await this.db.select().from(cmsApiKeys).where(eq(cmsApiKeys.siteId,s))).map(safe)}
 async revokeKey(s:string,id:string){return(await this.db.update(cmsApiKeys).set({revoked:true}).where(and(eq(cmsApiKeys.siteId,s),eq(cmsApiKeys.id,id))).returning()).length>0}
 async updateQuota(s:string,id:string,quota:number|null):Promise<SafeApiKey|null>{const row=(await this.db.update(cmsApiKeys).set({quotaPerMinute:quota}).where(and(eq(cmsApiKeys.siteId,s),eq(cmsApiKeys.id,id))).returning())[0];return row?safe(row):null}
 async verifyKey(secret:string):Promise<SafeApiKey|null>{const h=digest(secret),k=(await this.db.select().from(cmsApiKeys).where(and(eq(cmsApiKeys.keyHash,h),eq(cmsApiKeys.revoked,false))))[0];return k&&timingSafeEqual(Buffer.from(k.keyHash),Buffer.from(h))?safe(k):null}
 async recordUsage(s:string,m:string,a:number,p=new Date().toISOString().slice(0,7)){await this.db.insert(cmsUsageRecords).values({siteId:s,metric:m,amount:Math.max(0,a),periodMonth:p}).onConflictDoUpdate({target:[cmsUsageRecords.siteId,cmsUsageRecords.metric,cmsUsageRecords.periodMonth],set:{amount:sql`${cmsUsageRecords.amount}+${Math.max(0,a)}`,updatedAt:new Date()}})}
 async getUsageSummary(s:string,p=new Date().toISOString().slice(0,7)){const rows=await this.db.select().from(cmsUsageRecords).where(and(eq(cmsUsageRecords.siteId,s),eq(cmsUsageRecords.periodMonth,p)));return Object.fromEntries(rows.map((r:any)=>[r.metric,r.amount]))}
}
