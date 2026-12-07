import { cmsGet, cmsSend } from './client-base';
const base=(slug:string)=>`/api/v1/admin/sites/${encodeURIComponent(slug)}/api-mappings`;
export type MapperConfig={source:string;entityUid:string;fields:Record<string,string>;autoCreate:boolean;nonDestructiveUpsert:boolean};
export const cmsApiMapper={
 get:(slug:string,signal?:AbortSignal)=>cmsGet<{items:unknown[]}>(base(slug),signal),
 inspect:(slug:string,payload:unknown,signal?:AbortSignal)=>cmsSend<{nodes:unknown[]}>('POST',`${base(slug)}/inspect-json`,{payload},signal),
 save:(slug:string,body:MapperConfig,signal?:AbortSignal)=>cmsSend<{id:string}>('POST',base(slug),{name:body.entityUid||'API mapping',source:body.source,entityUid:body.entityUid,fields:body.fields},signal),
 preview:(slug:string,id:string,payload:unknown,signal?:AbortSignal)=>cmsSend<{preview:unknown}>('POST',`${base(slug)}/${encodeURIComponent(id)}/preview`,{payload},signal),
 sync:(slug:string,id:string,items:Record<string,unknown>[],signal?:AbortSignal)=>cmsSend<{synced:number}>('POST',`${base(slug)}/${encodeURIComponent(id)}/sync`,{items},signal),
};
