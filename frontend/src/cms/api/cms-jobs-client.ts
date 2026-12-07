import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Job={id:string;title:string;location?:string;description?:string;status?:string};
export const listPublicJobs=(s:string)=>cmsGet<{items:Job[]}>(p(`render/${e(s)}/jobs`));
export const applyPublicJob=(s:string,id:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/jobs/${e(id)}/applications`),b);
export const listAdminJobs=(s:string)=>cmsGet<{items:Job[]}>(p(`admin/sites/${e(s)}/jobs`));
export const upsertAdminJob=(s:string,b:unknown)=>cmsSend<Job>('POST',p(`admin/sites/${e(s)}/jobs`),b);
export const listAdminJobApplications=(s:string)=>cmsGet<{items:{id:string;jobTitle:string;email:string}[]}>(p(`admin/sites/${e(s)}/jobs/applications`));
