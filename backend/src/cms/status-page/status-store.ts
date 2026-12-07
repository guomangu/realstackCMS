import{randomUUID}from'node:crypto'
export type StatusComponent={id:string;siteId:string;name:string;status:string;description?:string|null;sortOrder:number}
export type StatusIncident={id:string;siteId:string;title:string;body:string;status:string;impact:string;updates:StatusUpdate[]}
export type StatusUpdate={id:string;siteId:string;incidentId:string;status:string;body:string}
export interface StatusStore{listComponents(siteId:string):Promise<StatusComponent[]>;createComponent(c:StatusComponent):Promise<StatusComponent>;updateComponent(siteId:string,id:string,c:Partial<StatusComponent>):Promise<StatusComponent|null>;deleteComponent(siteId:string,id:string):Promise<boolean>;listIncidents(siteId:string):Promise<StatusIncident[]>;createIncident(i:StatusIncident):Promise<StatusIncident>;updateIncident(siteId:string,id:string,p:Partial<StatusIncident>):Promise<StatusIncident|null>;addIncidentUpdate(u:StatusUpdate):Promise<StatusUpdate>;getPublicStatus(siteId:string):Promise<{components:StatusComponent[];incidents:StatusIncident[];status:string}>}
export class InMemoryStatusStore implements StatusStore{
 components:StatusComponent[]=[];incidents:StatusIncident[]=[];updates:StatusUpdate[]=[]
 async listComponents(s:string){return this.components.filter(x=>x.siteId===s).sort((a,b)=>a.sortOrder-b.sortOrder)}
 async createComponent(c:StatusComponent){const x={...c,id:c.id||randomUUID()};this.components.push(x);return x}
 async updateComponent(s:string,id:string,p:Partial<StatusComponent>){const x=this.components.find(v=>v.siteId===s&&v.id===id);if(x)Object.assign(x,p);return x??null}
 async deleteComponent(s:string,id:string){const n=this.components.length;this.components=this.components.filter(x=>x.siteId!==s||x.id!==id);return this.components.length<n}
 async listIncidents(s:string){return this.incidents.filter(x=>x.siteId===s).map(x=>({...x,updates:this.updates.filter(u=>u.incidentId===x.id)}))}
 async createIncident(i:StatusIncident){const x={...i,id:i.id||randomUUID(),updates:[]};this.incidents.push(x);return x}
 async updateIncident(s:string,id:string,p:Partial<StatusIncident>){const x=this.incidents.find(v=>v.siteId===s&&v.id===id);if(x)Object.assign(x,p);return x??null}
 async addIncidentUpdate(u:StatusUpdate){const x={...u,id:u.id||randomUUID()};this.updates.push(x);return x}
 async getPublicStatus(s:string){const components=await this.listComponents(s),incidents=await this.listIncidents(s);return{components,incidents,status:incidents.some(i=>i.status!=='resolved'&&i.status!=='closed')?'degraded':'operational'}}
}
