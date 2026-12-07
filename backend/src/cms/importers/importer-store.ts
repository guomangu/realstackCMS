export class ImporterStore {
 private pipelines:any[]=[];private jobs:any[]=[]
 async listPipelines(siteId:string){return this.pipelines.filter(x=>x.siteId===siteId)}
 async createPipeline(input:any){const x={...input,id:input.id||crypto.randomUUID(),enabled:true};this.pipelines.push(x);return x}
 async deletePipeline(id:string){const n=this.pipelines.length;this.pipelines=this.pipelines.filter(x=>x.id!==id);return n!==this.pipelines.length}
 async dryRunImport(pipelineId:string,records:any[]){const pipeline=this.pipelines.find(x=>x.id===pipelineId);if(!pipeline)throw Error('Pipeline not found');return {pipelineId,valid:records.length,errors:[],preview:records.slice(0,10)}}
 async runImport(pipelineId:string,records:any[]){const result=await this.dryRunImport(pipelineId,records),job={id:crypto.randomUUID(),pipelineId,status:'completed',input:records,result};this.jobs.push(job);return job}
 async listJobs(pipelineId:string){return this.jobs.filter(x=>!pipelineId||x.pipelineId===pipelineId)}
 async getSummary(siteId:string){const ids=new Set(this.pipelines.filter(x=>x.siteId===siteId).map(x=>x.id));const jobs=this.jobs.filter(x=>ids.has(x.pipelineId));return {pipelines:ids.size,jobs:jobs.length,failed:jobs.filter(x=>x.status==='failed').length}}
}
