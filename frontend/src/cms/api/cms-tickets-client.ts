import { cmsGet,cmsSend } from './client-base';
const e=encodeURIComponent,p=(s:string)=>`/api/v1/${s}`;
export type Ticket={id:string;subject:string;status:string;email?:string};
export const createPublicTicket=(slug:string,body:unknown)=>cmsSend<Ticket>('POST',p(`render/${e(slug)}/tickets`),body);
export const listPublicTickets=(slug:string,email:string)=>cmsGet<{items:Ticket[]}>(p(`render/${e(slug)}/tickets?email=${e(email)}`));
export const listAdminTickets=(slug:string,status?:string)=>cmsGet<{items:Ticket[]}>(p(`admin/sites/${e(slug)}/tickets${status?`?status=${e(status)}`:''}`));
export const replyAdminTicket=(slug:string,id:string,body:unknown)=>cmsSend<unknown>('POST',p(`admin/sites/${e(slug)}/tickets/${e(id)}/replies`),body);
export const updateAdminTicketStatus=(slug:string,id:string,status:string)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(slug)}/tickets/${e(id)}`),{status});
