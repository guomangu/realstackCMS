import { eq, and } from 'drizzle-orm'
import { cmsAutomations,cmsAutomationLogs } from '../../db/schema-automations.js'
import { InMemoryAutomationStore,type AutomationRule,type AutomationLog,type AutomationStore,type AutomationAction } from './automation-store.js'
export class PgAutomationStore implements AutomationStore{
 constructor(private db:any){}
 async listRules(siteId:string):Promise<AutomationRule[]>{return this.db.select().from(cmsAutomations).where(eq(cmsAutomations.siteId,siteId))}
 async upsertRule(r:AutomationRule):Promise<AutomationRule>{if(r.id){const old=await this.db.select().from(cmsAutomations).where(eq(cmsAutomations.id,r.id));if(old[0])return(await this.db.update(cmsAutomations).set(r).where(eq(cmsAutomations.id,r.id)).returning())[0]}return(await this.db.insert(cmsAutomations).values(r).returning())[0]}
 async toggleRule(siteId:string,id:string,active:boolean):Promise<AutomationRule|null>{return(await this.db.update(cmsAutomations).set({active}).where(and(eq(cmsAutomations.siteId,siteId),eq(cmsAutomations.id,id))).returning())[0]??null}
 async triggerEvent(siteId:string,event:string,payload:Record<string,unknown>,action?:AutomationAction,depth=0):Promise<AutomationLog[]>{const memory=new InMemoryAutomationStore();memory.rules=await this.listRules(siteId);const logs=await memory.triggerEvent(siteId,event,payload,action,depth);for(const l of logs)await this.db.insert(cmsAutomationLogs).values(l);return logs}
 async listLogs(siteId:string):Promise<AutomationLog[]>{return this.db.select().from(cmsAutomationLogs).where(eq(cmsAutomationLogs.siteId,siteId))}
}
