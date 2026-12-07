import{cmsGet,cmsSend}from'./client-base';const e=encodeURIComponent,p=(x:string)=>`/api/v1/${x}`;
export type Affiliate={id:string;code:string;name?:string;commissionRate?:number;clicks?:number;conversions?:number};
export const getPublicAffiliatePortal=(s:string)=>cmsGet<{items:Affiliate[]}>(p(`render/${e(s)}/affiliates`));
export const registerPublicAffiliate=(s:string,b:unknown)=>cmsSend<Affiliate>('POST',p(`render/${e(s)}/affiliates`),b);
export const listAdminAffiliates=(s:string)=>cmsGet<{items:Affiliate[]}>(p(`admin/sites/${e(s)}/affiliates`));
export const upsertAdminAffiliate=(s:string,b:unknown)=>cmsSend<Affiliate>('POST',p(`admin/sites/${e(s)}/affiliates`),b);
