import { cmsGet, cmsSend } from './client-base';
const e=encodeURIComponent, api=(s:string)=>`/api/v1/admin/sites/${s}/automations`;
export type Automation={id:string;name:string;trigger:string;enabled:boolean;config?:Record<string,unknown>};
export const listAdminAutomations=(slug:string)=>cmsGet<{items:Automation[]}>(api(e(slug)));
export const upsertAdminAutomation=(slug:string,body:unknown)=>cmsSend<Automation>('POST',api(e(slug)),body);
export const toggleAdminAutomation=(slug:string,id:string,enabled:boolean)=>cmsSend<unknown>('PATCH',`${api(e(slug))}/${e(id)}`,{enabled});
export const triggerAdminAutomationTest=(slug:string,id:string)=>cmsSend<unknown>('POST',`${api(e(slug))}/${e(id)}/test`);
export const listAdminAutomationLogs=(slug:string)=>cmsGet<{items:{id:string;status:string;message?:string}[]}>(`${api(e(slug))}/logs`);
