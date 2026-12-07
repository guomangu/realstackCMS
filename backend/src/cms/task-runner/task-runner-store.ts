export class TaskRunnerStore {
 private definitions:any[]=[];private runs:any[]=[]
 async listDefinitions(siteId:string){return this.definitions.filter(x=>x.siteId===siteId)}
 async createDefinition(input:any){const x={...input,id:input.id||crypto.randomUUID(),enabled:input.enabled??true};this.definitions.push(x);return x}
 async toggleDefinition(id:string,enabled?:boolean){const x=this.definitions.find(x=>x.id===id);if(!x)return null;x.enabled=enabled??!x.enabled;return x}
 async listRuns(definitionId:string){return this.runs.filter(x=>!definitionId||x.definitionId===definitionId)}
 async triggerRun(definitionId:string,input:any={}){const x={id:crypto.randomUUID(),definitionId,input,status:'queued',attempts:0};this.runs.push(x);return x}
 async retryRun(id:string){const x=this.runs.find(x=>x.id===id);if(!x)return null;x.attempts++;x.status='queued';return x}
 async getHealthSummary(){return {definitions:this.definitions.length,enabled:this.definitions.filter(x=>x.enabled).length,runs:this.runs.length,failed:this.runs.filter(x=>x.status==='failed').length}}
}
