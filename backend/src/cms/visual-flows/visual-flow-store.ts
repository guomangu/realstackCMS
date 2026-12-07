export class VisualFlowStore {
 protected flows:any[]=[];protected runs:any[]=[]
 async listFlows(siteId:string){return this.flows.filter(x=>x.siteId===siteId)}
 async getFlow(id:string){return this.flows.find(x=>x.id===id)||null}
 async createFlow(input:any){const x={...input,id:input.id||crypto.randomUUID(),enabled:input.enabled??true};this.flows.push(x);return x}
 async updateFlow(id:string,patch:any){const i=this.flows.findIndex(x=>x.id===id);if(i<0)return null;return this.flows[i]={...this.flows[i],...patch,id}}
 async deleteFlow(id:string){const n=this.flows.length;this.flows=this.flows.filter(x=>x.id!==id);return n!==this.flows.length}
 async listRuns(flowId:string){return this.runs.filter(x=>x.flowId===flowId)}
 async recordRun(flowId:string,run:any){const x={...run,id:run.id||crypto.randomUUID(),flowId,createdAt:new Date()};this.runs.push(x);return x}
}
