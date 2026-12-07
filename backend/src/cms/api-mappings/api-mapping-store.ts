export class ApiMappingStore {
 protected mappings:any[]=[];protected records:any[]=[]
 async listMappings(siteId:string){return this.mappings.filter(x=>x.siteId===siteId)}
 async getMapping(id:string){return this.mappings.find(x=>x.id===id)||null}
 async createMapping(input:any){const now=new Date(),x={...input,id:input.id||crypto.randomUUID(),createdAt:now,updatedAt:now};this.mappings.push(x);return x}
 async updateMapping(id:string,patch:any){const i=this.mappings.findIndex(x=>x.id===id);if(i<0)return null;return this.mappings[i]={...this.mappings[i],...patch,id,updatedAt:new Date()}}
 async deleteMapping(id:string){const n=this.mappings.length;this.mappings=this.mappings.filter(x=>x.id!==id);return n!==this.mappings.length}
 async listExternalRecords(siteId:string,source?:string){return this.records.filter(x=>x.siteId===siteId&&(!source||x.externalSource===source))}
 async upsertExternalRecords(records:any[]){return records.map(input=>{const i=this.records.findIndex(x=>x.siteId===input.siteId&&x.externalSource===input.externalSource&&x.externalId===input.externalId);if(i<0){const x={...input,id:input.id||crypto.randomUUID(),updatedAt:new Date()};this.records.push(x);return x}return this.records[i]={...this.records[i],...input,id:this.records[i].id,updatedAt:new Date()}})}
}
