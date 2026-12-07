import {eq,and} from 'drizzle-orm';import {cmsFeatureFlags,cmsGdprRequests} from '../../db/schema-flags.js';import {InMemoryFlagStore,type FeatureFlag,type GdprRequest,type FlagStore} from './flag-store.js'
export class PgFlagStore implements FlagStore{
 constructor(private db:any){}
 async listFlags(s:string):Promise<FeatureFlag[]>{return this.db.select().from(cmsFeatureFlags).where(eq(cmsFeatureFlags.siteId,s))}
 async upsertFlag(f:FeatureFlag):Promise<FeatureFlag>{const x=await this.db.select().from(cmsFeatureFlags).where(and(eq(cmsFeatureFlags.siteId,f.siteId),eq(cmsFeatureFlags.flagKey,f.flagKey)));if(x[0])return(await this.db.update(cmsFeatureFlags).set({...f,updatedAt:new Date()}).where(eq(cmsFeatureFlags.id,x[0].id)).returning())[0];return(await this.db.insert(cmsFeatureFlags).values(f).returning())[0]}
 async evaluateFlags(s:string,subject:string){const m=new InMemoryFlagStore();m.flags=await this.listFlags(s);return m.evaluateFlags(s,subject)}
 async createGdprRequest(r:GdprRequest):Promise<GdprRequest>{return(await this.db.insert(cmsGdprRequests).values(r).returning())[0]}
 async listGdprRequests(s:string):Promise<GdprRequest[]>{return this.db.select().from(cmsGdprRequests).where(eq(cmsGdprRequests.siteId,s))}
 async completeGdprRequest(s:string,id:string,result:unknown):Promise<GdprRequest|null>{return(await this.db.update(cmsGdprRequests).set({status:'completed',resultJson:result}).where(and(eq(cmsGdprRequests.siteId,s),eq(cmsGdprRequests.id,id))).returning())[0]??null}
}
