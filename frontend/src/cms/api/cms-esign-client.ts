import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type SignatureRequest={id:string;title:string;status:string;signerEmail?:string};
export const createPublicSignatureRequest=(s:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/esign/requests`),b);
export const listAdminSignatureRequests=(s:string)=>cmsGet<{items:SignatureRequest[]}>(p(`admin/sites/${e(s)}/esign/requests`));
export const sendAdminSignatureReminder=(s:string,id:string)=>cmsSend<unknown>('POST',p(`admin/sites/${e(s)}/esign/requests/${e(id)}/remind`));
