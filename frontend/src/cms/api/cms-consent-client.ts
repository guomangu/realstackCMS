import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type ConsentSettings={enabled:boolean;message?:string;categories?:string[]};
export const getPublicConsentSettings=(s:string)=>cmsGet<ConsentSettings>(p(`render/${e(s)}/consent`));
export const savePublicConsent=(s:string,b:unknown)=>cmsSend<unknown>('POST',p(`render/${e(s)}/consent`),b);
export const getAdminConsentSettings=(s:string)=>cmsGet<ConsentSettings>(p(`admin/sites/${e(s)}/consent`));
export const updateAdminConsentSettings=(s:string,b:unknown)=>cmsSend<ConsentSettings>('PUT',p(`admin/sites/${e(s)}/consent`),b);
