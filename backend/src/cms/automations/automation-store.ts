import { randomUUID } from 'node:crypto'
export type AutomationRule={id:string;siteId:string;name:string;triggerEvent:string;conditionJson:Record<string,unknown>;actionType:'webhook'|'email'|'crm_tag'|'analytics_event';actionConfig:Record<string,unknown>;active:boolean}
export type AutomationLog={id:string;siteId:string;automationId:string;triggerEvent:string;status:'executed'|'skipped'|'failed';detail?:string|null}
export type AutomationAction=(rule:AutomationRule,payload:Record<string,unknown>)=>Promise<void>
const matches=(condition:Record<string,unknown>,payload:Record<string,unknown>)=>Object.entries(condition).every(([k,v])=>payload[k]===v)
export interface AutomationStore{listRules(siteId:string):Promise<AutomationRule[]>;upsertRule(rule:AutomationRule):Promise<AutomationRule>;toggleRule(siteId:string,id:string,active:boolean):Promise<AutomationRule|null>;triggerEvent(siteId:string,event:string,payload:Record<string,unknown>,action?:AutomationAction,depth?:number):Promise<AutomationLog[]>;listLogs(siteId:string):Promise<AutomationLog[]>}
export class InMemoryAutomationStore implements AutomationStore{
 rules:AutomationRule[]=[];logs:AutomationLog[]=[]
 async listRules(s:string){return this.rules.filter(r=>r.siteId===s)}
 async upsertRule(r:AutomationRule){this.rules=this.rules.filter(x=>x.id!==r.id);this.rules.push(r);return r}
 async toggleRule(s:string,id:string,active:boolean){const r=this.rules.find(x=>x.siteId===s&&x.id===id);if(r)r.active=active;return r??null}
 async triggerEvent(siteId:string,event:string,payload:Record<string,unknown>,action?:AutomationAction,depth=0){if(depth>3)throw Error('Automation recursion depth exceeded');const out:AutomationLog[]=[];for(const r of this.rules.filter(x=>x.siteId===siteId&&x.active&&x.triggerEvent===event)){const log:AutomationLog={id:randomUUID(),siteId,automationId:r.id,triggerEvent:event,status:'skipped'};try{if(matches(r.conditionJson,payload)){await action?.(r,payload);log.status='executed'}else log.detail='Condition did not match'}catch(e){log.status='failed';log.detail=String(e)}this.logs.push(log);out.push(log)}return out}
 async listLogs(s:string){return this.logs.filter(l=>l.siteId===s)}
}
