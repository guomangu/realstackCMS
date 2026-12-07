import{randomUUID}from'node:crypto'
export type AlertRule={id:string;siteId:string;name:string;metric:'error_rate'|'quota_80pct'|'webhook_fail';threshold:number;channel:'email'|'webhook';active:boolean}
export type AlertEvent={id:string;siteId:string;ruleId:string;message:string;acknowledged:boolean}
export interface AlertStore{listRules(siteId:string):Promise<AlertRule[]>;upsertRule(r:AlertRule):Promise<AlertRule>;triggerAlert(siteId:string,metric:AlertRule['metric'],value:number,message:string):Promise<AlertEvent[]>;listEvents(siteId:string):Promise<AlertEvent[]>;acknowledgeEvent(siteId:string,id:string):Promise<AlertEvent|null>}
export class InMemoryAlertStore implements AlertStore{
 rules:AlertRule[]=[];events:AlertEvent[]=[]
 async listRules(s:string){return this.rules.filter(x=>x.siteId===s)}
 async upsertRule(r:AlertRule){this.rules=this.rules.filter(x=>x.id!==r.id);this.rules.push(r);return r}
 async triggerAlert(s:string,metric:AlertRule['metric'],value:number,message:string){const out:AlertEvent[]=[];for(const r of this.rules.filter(x=>x.siteId===s&&x.active&&x.metric===metric&&value>=x.threshold)){const e={id:randomUUID(),siteId:s,ruleId:r.id,message,acknowledged:false};this.events.push(e);out.push(e)}return out}
 async listEvents(s:string){return this.events.filter(x=>x.siteId===s)}
 async acknowledgeEvent(s:string,id:string){const e=this.events.find(x=>x.siteId===s&&x.id===id);if(e)e.acknowledged=true;return e??null}
}
