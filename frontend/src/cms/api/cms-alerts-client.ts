import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type HealthAlert={id:string;name:string;url:string;enabled:boolean;status?:string};
export const listAdminHealthAlerts=(s:string)=>cmsGet<{items:HealthAlert[]}>(p(`admin/sites/${e(s)}/alerts/rules`));
export const upsertAdminHealthAlert=(s:string,b:unknown)=>cmsSend<HealthAlert>('POST',p(`admin/sites/${e(s)}/alerts/rules`),b);
export const runAdminHealthCheck=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/alerts/events/${e(id)}/ack`));
export const listAdminHealthIncidents=(s:string)=>cmsGet<{items:{id:string;status:string;message?:string}[]}>(p(`admin/sites/${e(s)}/alerts/events`));
