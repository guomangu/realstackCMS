import{createHash,randomUUID}from'node:crypto'
export type ExperimentVariant={key:string;weight:number}
export type Experiment={id:string;siteId:string;name:string;experimentKey:string;variants:ExperimentVariant[];active:boolean}
export type ExperimentEvent={id:string;siteId:string;experimentId:string;variant:string;eventType:string;subjectHash:string}
export interface ExperimentStore{list(siteId:string):Promise<Experiment[]>;create(e:Experiment):Promise<Experiment>;update(siteId:string,id:string,p:Partial<Experiment>):Promise<Experiment|null>;remove(siteId:string,id:string):Promise<boolean>;assignVariant(siteId:string,key:string,subject:string):Promise<string|null>;recordEvent(siteId:string,key:string,variant:string,subject:string,eventType:string):Promise<ExperimentEvent>;getResults(siteId:string,id:string):Promise<Record<string,{assigned:number;events:number}>>}
export class InMemoryExperimentStore implements ExperimentStore{
 experiments:Experiment[]=[];events:ExperimentEvent[]=[]
 async list(s:string){return this.experiments.filter(x=>x.siteId===s)}
 async create(e:Experiment){const x={...e,id:e.id||randomUUID()};this.experiments.push(x);return x}
 async update(s:string,id:string,p:Partial<Experiment>){const e=this.experiments.find(x=>x.siteId===s&&x.id===id);if(e)Object.assign(e,p);return e??null}
 async remove(s:string,id:string){const n=this.experiments.length;this.experiments=this.experiments.filter(x=>x.siteId!==s||x.id!==id);return this.experiments.length<n}
 async assignVariant(s:string,key:string,subject:string){const e=this.experiments.find(x=>x.siteId===s&&x.experimentKey===key&&x.active);if(!e||!e.variants.length)return null;const bucket=parseInt(createHash('sha256').update(`${s}:${key}:${subject}`).digest('hex').slice(0,8),16)%100,total=e.variants.reduce((n,v)=>n+Math.max(0,v.weight),0)||e.variants.length;let n=bucket*total/100;return e.variants.find(v=>(n-=Math.max(0,v.weight))<0)?.key||e.variants.at(-1)!.key}
 async recordEvent(s:string,key:string,variant:string,subject:string,eventType:string){const e=this.experiments.find(x=>x.siteId===s&&x.experimentKey===key);if(!e)throw Error('Experiment not found');const v={id:randomUUID(),siteId:s,experimentId:e.id,variant,eventType,subjectHash:createHash('sha256').update(`${key}:${subject}`).digest('hex')};this.events.push(v);return v}
 async getResults(s:string,id:string){const out:Record<string,{assigned:number;events:number}>={};for(const e of this.events.filter(x=>x.siteId===s&&x.experimentId===id)){const r=out[e.variant]||{assigned:0,events:0};r.events++;if(e.eventType==='exposure')r.assigned++;out[e.variant]=r}return out}
}
