import{and,eq}from'drizzle-orm'
import{ApiMappingStore}from'./api-mapping-store.js'
import{cmsApiEntityMappings,cmsExternalEntityRecords}from'../../db/schema-api-mappings.js'
export class ApiMappingPgStore extends ApiMappingStore {
 constructor(readonly db:any){super()}
 private shape(row:any){return row?{...row,...(row.mapping||{})}:null}
 async listMappings(siteId:string){return(await this.db.select().from(cmsApiEntityMappings).where(eq(cmsApiEntityMappings.siteId,siteId))).map((r:any)=>this.shape(r))}
 async getMapping(id:string){return this.shape((await this.db.select().from(cmsApiEntityMappings).where(eq(cmsApiEntityMappings.id,id)).limit(1))[0])}
 async createMapping(input:any){const{fields={},relations={},externalIdPath='id',preserveFields=['relations','comments'],...row}=input;return this.shape((await this.db.insert(cmsApiEntityMappings).values({...row,mapping:{fields,relations,externalIdPath,preserveFields}}).returning())[0])}
 async updateMapping(id:string,patch:any){
  const current=await this.getMapping(id);if(!current)return null
  const{fields,relations,externalIdPath,preserveFields,...row}=patch
  const mapping=Object.assign({},current.mapping,fields===undefined?{}:{fields},relations===undefined?{}:{relations},externalIdPath===undefined?{}:{externalIdPath},preserveFields===undefined?{}:{preserveFields})
  return this.shape((await this.db.update(cmsApiEntityMappings).set({...row,mapping,updatedAt:new Date()}).where(eq(cmsApiEntityMappings.id,id)).returning())[0])
 }
 async deleteMapping(id:string){return(await this.db.delete(cmsApiEntityMappings).where(eq(cmsApiEntityMappings.id,id)).returning()).length>0}
 async listExternalRecords(siteId:string,source?:string){const where=source?and(eq(cmsExternalEntityRecords.siteId,siteId),eq(cmsExternalEntityRecords.externalSource,source)):eq(cmsExternalEntityRecords.siteId,siteId);return this.db.select().from(cmsExternalEntityRecords).where(where)}
 async upsertExternalRecords(records:any[]){const result=[];for(const input of records){const row=(await this.db.insert(cmsExternalEntityRecords).values({...input,updatedAt:new Date()}).onConflictDoUpdate({target:[cmsExternalEntityRecords.siteId,cmsExternalEntityRecords.externalSource,cmsExternalEntityRecords.externalId],set:{mappingId:input.mappingId,entityUid:input.entityUid,docId:input.docId,data:input.data,updatedAt:new Date()}}).returning())[0];result.push(row)}return result}
}
