import { cmsGet,cmsSend } from './client-base';
const e=encodeURIComponent,p=(s:string)=>`/api/v1/${s}`;
export type Ticket={id:string;subject:string;status:'open'|'in_progress'|'resolved'|'closed';customerEmail?:string};
export type PublicTicketInput={customerEmail:string;subject:string;body:string};
export const createPublicTicket=(slug:string,body:PublicTicketInput)=>cmsSend<Ticket>('POST',p(`render/${e(slug)}/tickets`),body);
export const listPublicTickets=(slug:string,email:string)=>cmsGet<{items:Ticket[]}>(p(`render/${e(slug)}/tickets?email=${e(email)}`));
export const listAdminTickets=(slug:string)=>cmsGet<{items:Ticket[]}>(p(`admin/sites/${e(slug)}/tickets`));
export const replyAdminTicket=(slug:string,id:string,body:{body:string})=>cmsSend<unknown>('POST',p(`admin/sites/${e(slug)}/tickets/${e(id)}/reply`),body);
export const updateAdminTicketStatus=(slug:string,id:string,status:Ticket['status'])=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(slug)}/tickets/${e(id)}/status`),{status});
