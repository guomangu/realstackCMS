import{eq,and}from'drizzle-orm';import{cmsAlertRules,cmsAlertEvents}from'../../db/schema-alerts.js';import type{AlertStore,AlertRule,AlertEvent}from'./alert-store.js'
export class PgAlertStore implements AlertStore{
 constructor(private db:any){}
 async listRules(s:string):Promise<AlertRule[]>{return this.db.select().from(cmsAlertRules).where(eq(cmsAlertRules.siteId,s))}
 async upsertRule(r:AlertRule):Promise<AlertRule>{if(r.id){const x=await this.db.select().from(cmsAlertRules).where(eq(cmsAlertRules.id,r.id));if(x[0])return(await this.db.update(cmsAlertRules).set(r).where(eq(cmsAlertRules.id,r.id)).returning())[0]}return(await this.db.insert(cmsAlertRules).values(r).returning())[0]}
 async triggerAlert(s:string,m:AlertRule['metric'],v:number,msg:string):Promise<AlertEvent[]>{const rules=(await this.listRules(s)).filter(r=>r.active&&r.metric===m&&v>=r.threshold),out=[];for(const r of rules)out.push((await this.db.insert(cmsAlertEvents).values({siteId:s,ruleId:r.id,message:msg}).returning())[0]);return out}
 async listEvents(s:string):Promise<AlertEvent[]>{return this.db.select().from(cmsAlertEvents).where(eq(cmsAlertEvents.siteId,s))}
 async acknowledgeEvent(s:string,id:string):Promise<AlertEvent|null>{return(await this.db.update(cmsAlertEvents).set({acknowledged:true}).where(and(eq(cmsAlertEvents.siteId,s),eq(cmsAlertEvents.id,id))).returning())[0]??null}
}
