import {createHash,randomUUID} from 'node:crypto'
export type FeatureFlag={id:string;siteId:string;flagKey:string;enabled:boolean;rolloutPct:number;rules:Record<string,unknown>}
export type GdprRequest={id:string;siteId:string;requesterEmail:string;kind:'export'|'erasure';status:'pending'|'completed';resultJson?:unknown}
export interface FlagStore{listFlags(siteId:string):Promise<FeatureFlag[]>;upsertFlag(f:FeatureFlag):Promise<FeatureFlag>;evaluateFlags(siteId:string,subject:string):Promise<Record<string,boolean>>;createGdprRequest(r:GdprRequest):Promise<GdprRequest>;listGdprRequests(siteId:string):Promise<GdprRequest[]>;completeGdprRequest(siteId:string,id:string,result:unknown):Promise<GdprRequest|null>}
export class InMemoryFlagStore implements FlagStore{
 flags:FeatureFlag[]=[];requests:GdprRequest[]=[]
 async listFlags(s:string){return this.flags.filter(x=>x.siteId===s)}
 async upsertFlag(f:FeatureFlag){this.flags=this.flags.filter(x=>x.siteId!==f.siteId||x.flagKey!==f.flagKey);this.flags.push(f);return f}
 async evaluateFlags(s:string,subject:string){const out:Record<string,boolean>={};for(const f of await this.listFlags(s)){const bucket=parseInt(createHash('sha256').update(`${s}:${f.flagKey}:${subject}`).digest('hex').slice(0,8),16)%100;out[f.flagKey]=f.enabled&&bucket<Math.max(0,Math.min(100,f.rolloutPct))}return out}
 async createGdprRequest(r:GdprRequest){const v={...r,id:r.id||randomUUID(),status:'pending' as const};this.requests.push(v);return v}
 async listGdprRequests(s:string){return this.requests.filter(x=>x.siteId===s)}
 async completeGdprRequest(s:string,id:string,result:unknown){const r=this.requests.find(x=>x.siteId===s&&x.id===id);if(r){r.status='completed';r.resultJson=result}return r??null}
}
