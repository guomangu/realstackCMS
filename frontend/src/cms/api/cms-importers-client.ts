import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type ImportJob={id:string;source:string;status:string;processed?:number;total?:number};
export const listAdminImportJobs=(s:string)=>cmsGet<{items:ImportJob[]}>(p(`admin/sites/${e(s)}/importers`));
export const createAdminImportJob=(s:string,b:unknown)=>cmsSend<ImportJob>('POST',p(`admin/sites/${e(s)}/importers`),b);
export const getAdminImportJob=(s:string,id:string)=>cmsGet<ImportJob>(p(`admin/sites/${e(s)}/importers/${e(id)}`));
export const getPublicImportStatus=(s:string,id:string)=>cmsGet<ImportJob>(p(`render/${e(s)}/importers/${e(id)}`));
export const cancelAdminImportJob=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/importers/${e(id)}/cancel`));
