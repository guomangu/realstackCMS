import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type StatusIncident={id:string;title:string;status:string;updatedAt?:string};export type StatusService={id:string;name:string;status:string};
export const getPublicStatusPage=(s:string)=>cmsGet<{services:StatusService[];incidents:StatusIncident[]}>(p(`render/${e(s)}/status`));
export const listAdminStatusComponents=(s:string)=>cmsGet<{items:StatusService[]}>(p(`admin/sites/${e(s)}/status/components`));
export const createAdminStatusComponent=(s:string,b:unknown)=>cmsSend<StatusService>('POST',p(`admin/sites/${e(s)}/status/components`),b);
export const listAdminStatusIncidents=(s:string)=>cmsGet<{items:StatusIncident[]}>(p(`admin/sites/${e(s)}/status/incidents`));
export const createAdminStatusIncident=(s:string,b:unknown)=>cmsSend<StatusIncident>('POST',p(`admin/sites/${e(s)}/status/incidents`),b);
export const updateAdminStatusIncident=(s:string,id:string,b:unknown)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/status/incidents/${e(id)}`),b);
