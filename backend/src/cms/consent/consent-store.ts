export class ConsentStore {
 private configs=new Map<string,any>();private records:any[]=[]
 async getConfig(siteId:string){return this.configs.get(siteId)||null}
 async upsertConfig(siteId:string,config:any){const next={...config,siteId};this.configs.set(siteId,next);return next}
 async recordChoice(siteId:string,subject:string,choice:any){const record={id:crypto.randomUUID(),siteId,subject,choice,createdAt:new Date()};this.records.push(record);return record}
 async listRecords(siteId:string){return this.records.filter(x=>x.siteId===siteId)}
}
