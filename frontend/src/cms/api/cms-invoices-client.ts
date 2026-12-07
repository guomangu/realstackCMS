import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Invoice={id:string;number:string;customer:string;totalCents:number;status:string;htmlUrl?:string};
export const getPublicInvoice=(s:string,id:string)=>cmsGet<Invoice>(p(`render/${e(s)}/invoices/${e(id)}`));
export const getPublicInvoiceHtmlUrl=(s:string,id:string)=>p(`render/${e(s)}/invoices/${e(id)}/html`);
export const listAdminInvoices=(s:string)=>cmsGet<{items:Invoice[]}>(p(`admin/sites/${e(s)}/invoices`));
export const createAdminInvoice=(s:string,b:unknown)=>cmsSend<Invoice>('POST',p(`admin/sites/${e(s)}/invoices`),b);
