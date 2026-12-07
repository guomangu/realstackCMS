import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Experiment={id:string;name:string;experimentKey:string;active:boolean;variants:{key:string;weight:number}[]};
export const getPublicExperiment=(s:string,id:string)=>cmsGet<Experiment>(p(`render/${e(s)}/experiments/${e(id)}`));
export const listAdminExperiments=(s:string)=>cmsGet<{items:Experiment[]}>(p(`admin/sites/${e(s)}/experiments`));
export const upsertAdminExperiment=(s:string,b:unknown)=>cmsSend<Experiment>('POST',p(`admin/sites/${e(s)}/experiments`),b);
export const toggleAdminExperiment=(s:string,id:string,active:boolean)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/experiments/${e(id)}`),{active});
