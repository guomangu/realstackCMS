import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type ScheduledContent={id:string;title:string;publishAt:string;status:string};
export const listAdminScheduledContent=(s:string)=>cmsGet<{items:ScheduledContent[]}>(p(`admin/sites/${e(s)}/scheduler`));
export const scheduleAdminContent=(s:string,b:unknown)=>cmsSend<ScheduledContent>('POST',p(`admin/sites/${e(s)}/scheduler`),b);
export const updateScheduledContent=(s:string,id:string,b:unknown)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/scheduler/${e(id)}`),b);
export const deleteScheduledContent=(s:string,id:string)=>cmsSend<unknown>('DELETE',p(`admin/sites/${e(s)}/scheduler/${e(id)}`));
