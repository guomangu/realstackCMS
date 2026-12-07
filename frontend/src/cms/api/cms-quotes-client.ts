import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Quote={id:string;company:string;email:string;status:string};
export const createPublicQuoteRequest=(s:string,b:unknown)=>cmsSend<Quote>('POST',p(`render/${e(s)}/quotes`),b);
export const listAdminQuotes=(s:string)=>cmsGet<{items:Quote[]}>(p(`admin/sites/${e(s)}/quotes`));
export const updateAdminQuoteStatus=(s:string,id:string,status:string)=>cmsSend<unknown>('PATCH',p(`admin/sites/${e(s)}/quotes/${e(id)}`),{status});
