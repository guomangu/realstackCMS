import { cmsGet, cmsSend } from './client-base';
const base=(slug:string)=>`/api/v1/admin/sites/${encodeURIComponent(slug)}/api-mappings`;
export type MapperConfig={source:string;entityUid:string;fields:Record<string,string>;autoCreate:boolean;nonDestructiveUpsert:boolean};
export const cmsApiMapper={
 get:(slug:string)=>cmsGet<{items:unknown[]}>(base(slug)),
 inspect:(slug:string,payload:unknown)=>cmsSend<{nodes:unknown[]}>('POST',`${base(slug)}/inspect-json`,{payload}),
 save:(slug:string,body:MapperConfig)=>cmsSend<{id:string}>('POST',base(slug),{name:body.entityUid||'API mapping',source:body.source,entityUid:body.entityUid,fields:body.fields}),
 preview:(slug:string,id:string,payload:unknown)=>cmsSend<{preview:unknown}>('POST',`${base(slug)}/${encodeURIComponent(id)}/preview`,{payload}),
 sync:(slug:string,id:string,items:Record<string,unknown>[])=>cmsSend<{synced:number}>('POST',`${base(slug)}/${encodeURIComponent(id)}/sync`,{items}),
};
