import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type HealthAlert={id:string;name:string;url:string;enabled:boolean;status?:string};
export const listAdminHealthAlerts=(s:string)=>cmsGet<{items:HealthAlert[]}>(p(`admin/sites/${e(s)}/health-alerts`));
export const upsertAdminHealthAlert=(s:string,b:unknown)=>cmsSend<HealthAlert>('POST',p(`admin/sites/${e(s)}/health-alerts`),b);
export const runAdminHealthCheck=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/health-alerts/${e(id)}/check`));
export const listAdminHealthIncidents=(s:string)=>cmsGet<{items:{id:string;status:string;message?:string}[]}>(p(`admin/sites/${e(s)}/health-alerts/incidents`));
