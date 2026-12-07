import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type DirectoryEntry={id:string;name:string;description?:string;category?:string;rating?:number};
export const listPublicDirectory=(s:string)=>cmsGet<{items:DirectoryEntry[]}>(p(`render/${e(s)}/directory`));
export const submitPublicReview=(s:string,id:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/directory/${e(id)}/reviews`),b);
export const listAdminDirectory=(s:string)=>cmsGet<{items:DirectoryEntry[]}>(p(`admin/sites/${e(s)}/directory`));
export const upsertAdminDirectory=(s:string,b:unknown)=>cmsSend<DirectoryEntry>('POST',p(`admin/sites/${e(s)}/directory`),b);
