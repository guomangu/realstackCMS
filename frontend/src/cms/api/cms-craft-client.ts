import {cmsGet,cmsSend} from './client-base';const b=(s:string)=>`/api/v1/admin/sites/${encodeURIComponent(s)}/craft`;
export const cmsCraft={
 listViews:(s:string)=>cmsGet<{items:{id:string;name:string;entityUid?:string;filters?:unknown}[]}>(`${b(s)}/views`),
 saveView:(s:string,body:unknown)=>cmsSend('POST',`${b(s)}/views`,body),
 deleteView:(s:string,id:string)=>cmsSend('DELETE',`${b(s)}/views/${encodeURIComponent(id)}`),
 draft:(s:string,id:string,body:unknown)=>cmsSend('PUT',`${b(s)}/documents/${encodeURIComponent(id)}/draft`,body),
 getDraft:(s:string,id:string)=>cmsGet<unknown>(`${b(s)}/documents/${encodeURIComponent(id)}/draft`),
 revisions:(s:string,id:string)=>cmsGet<{items:unknown[]}>(`${b(s)}/documents/${encodeURIComponent(id)}/revisions`),
 restore:(s:string,id:string,revisionId:string)=>cmsSend('POST',`${b(s)}/documents/${encodeURIComponent(id)}/revisions/${encodeURIComponent(revisionId)}/restore`),
 heartbeatPresence:(s:string,id:string)=>cmsSend('POST',`${b(s)}/documents/${encodeURIComponent(id)}/presence`,{}),
 replaceMedia:(s:string,id:string,body:unknown)=>cmsSend('PUT',`${b(s)}/media/${encodeURIComponent(id)}`,body),
 layout:(s:string,id:string,body:unknown)=>cmsSend('PUT',`${b(s)}/entities/${encodeURIComponent(id)}/layout`,body),
 getLayout:(s:string,id:string)=>cmsGet<unknown>(`${b(s)}/entities/${encodeURIComponent(id)}/layout`),
 listReusableFields:(s:string)=>cmsGet<{items:unknown[]}>(`${b(s)}/reusable-fields`),
 createReusableField:(s:string,body:unknown)=>cmsSend('POST',`${b(s)}/reusable-fields`,body),
 deleteReusableField:(s:string,id:string)=>cmsSend('DELETE',`${b(s)}/reusable-fields/${encodeURIComponent(id)}`),
};
