import { cmsGet, cmsSend } from './client-base';
const base=(slug:string)=>`/api/v1/admin/sites/${encodeURIComponent(slug)}`;
export const cmsHeadlessCollab={
 query:(slug:string,query:string,variables?:Record<string,unknown>)=>cmsSend<{data:unknown;errors?:unknown[]}>('POST',`/api/v1/graphql/${encodeURIComponent(slug)}`,{query,variables}),
 persisted:(slug:string)=>cmsGet<{items:{id:string;name:string;query:string}[]}>(`${base(slug)}/persisted-queries`),
 saveQuery:(slug:string,body:unknown)=>cmsSend('POST',`${base(slug)}/persisted-queries`,body),
 staging:(slug:string)=>cmsGet<{items:{id:string;environment:string;updatedAt?:string;content?:unknown}[]}>(`${base(slug)}/staging/environments`),
 snapshot:(slug:string,environment:string)=>cmsSend('POST',`${base(slug)}/staging/snapshot`,{environment}),
 diff:(slug:string)=>cmsGet<unknown>(`${base(slug)}/staging/diff`),
 promote:(slug:string,snapshotId:string,targetEnvironment:string)=>cmsSend('POST',`${base(slug)}/staging/promote`,{snapshotId,targetEnvironment}),
 comments:(slug:string,documentId:string,field:string)=>cmsGet<{items:{id:string;authorName:string;body:string;resolved:boolean}[]}>(`${base(slug)}/documents/${encodeURIComponent(documentId)}/comments?fieldName=${encodeURIComponent(field)}`),
 addComment:(slug:string,documentId:string,body:unknown)=>cmsSend('POST',`${base(slug)}/documents/${encodeURIComponent(documentId)}/comments`,body),
 resolveComment:(slug:string,documentId:string,id:string)=>cmsSend('PATCH',`${base(slug)}/documents/${encodeURIComponent(documentId)}/comments/${encodeURIComponent(id)}/resolve`,{}),
 unreadMentions:(slug:string,user:string)=>cmsGet<{items:unknown[]}>(`${base(slug)}/mentions?user=${encodeURIComponent(user)}`),
};
